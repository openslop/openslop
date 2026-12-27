import { beforeEach, describe, expect, it } from "vitest";
import type { Descendant } from "slate";
import { getCanvasElements } from "@/lib/canvas/assets";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import {
	isGeneratable,
	SCENE_TYPE,
	type AssetElement,
	type ContentElement,
	type Scene,
} from "@/lib/canvas/types";
import {
	DEFAULT_CONNECTOR_REGISTRY,
	type ConnectorRegistry,
} from "@/lib/connectors/registry";
import type { ConnectorPlugin } from "@/lib/connectors/types";
import { flattenGraph, type BuildContext } from "../graph";
import { GenerationGraph, pluginRecords } from "../generation-graph";
import { buildCtx, EMPTY_CONTEXT, PROJECT_ID } from "./_context";

const linked = { continuity: "true" };
const PREVIOUS = "the previous visual";

let assets: AssetElement[];
let document: Descendant[];
let registry: ConnectorRegistry;
let graph: GenerationGraph;

const contextNow = (): BuildContext =>
	buildCtx(getCanvasElements([...assets, ...document]), { registry });

const UNBUILDABLE: ConnectorRegistry = {
	...DEFAULT_CONNECTOR_REGISTRY,
	image: {
		plugins: [
			{
				name: "itself",
				dependencies: [
					(self, { canvas }) => ({
						self: canvas
							.filter(isGeneratable)
							.find((element) => element.id === self.id),
					}),
				],
			},
		],
	},
};

const edit = (...elements: ContentElement[]) => {
	const scene: Scene = {
		id: "scene-1",
		type: SCENE_TYPE,
		children: elements,
	};
	document = [scene];
	graph = new GenerationGraph(contextNow(), graph);
};

const nodeOf = (content: ContentElement) => graph.resolve(content);

beforeEach(() => {
	assets = [];
	document = [];
	registry = DEFAULT_CONNECTOR_REGISTRY;
	graph = new GenerationGraph(contextNow());
});

describe("GenerationGraph", () => {
	it("books every request, dependencies included, to the project it is built for", () => {
		const image = element("img", "image", "a sunset");
		const video = element("vid", "video", "a pan", linked);
		edit(image, video);

		expect(
			flattenGraph([nodeOf(video)]).map(({ request }) => request.projectId),
		).toEqual([PROJECT_ID, PROJECT_ID]);
	});

	it("builds a node once, however many read it", () => {
		const image = element("img", "image", "a sunset");
		const video = element("vid", "video", "a pan");
		edit(image, video);

		const node = nodeOf(image);
		nodeOf(video);

		expect(nodeOf(image)).toBe(node);
	});

	it("shares a node between every dependent that reaches it", () => {
		const first = element("first", "video", "a pan", linked);
		const second = element("second", "video", "a zoom", linked);
		const third = element("third", "video", "a tilt", linked);
		edit(first, second, third);

		const reached = nodeOf(second).dependsOn[PREVIOUS];

		expect(reached).toBe(nodeOf(first));
		expect(nodeOf(third).dependsOn[PREVIOUS]?.dependsOn[PREVIOUS]).toBe(
			reached,
		);
	});

	it("keeps a node that reads as it did a revision ago", () => {
		const image = element("img", "image", "a sunset");
		edit(image, element("nar", "speech", "hello"));
		const before = nodeOf(image);

		edit(image, element("nar", "speech", "hello there"));

		expect(nodeOf(image)).toBe(before);
	});

	it("replaces an edited node and every node that depends on it", () => {
		const second = element("second", "video", "a zoom", linked);
		const speech = element("nar", "speech", "hello");
		edit(element("first", "video", "a pan", linked), second, speech);
		const dependent = nodeOf(second);
		const bystander = nodeOf(speech);

		edit(element("first", "video", "a slow pan", linked), second, speech);

		expect(nodeOf(second)).not.toBe(dependent);
		expect(nodeOf(second).dependsOn[PREVIOUS]?.inputs.prompt).toBe(
			"a slow pan",
		);
		expect(nodeOf(speech)).toBe(bystander);
	});

	it("replaces a node whose dependency became another element", () => {
		const image = element("img", "image", "a sunset");
		const other = element("other", "image", "a sunrise");
		const video = element("vid", "video", "a pan", linked);
		edit(image, other, video);
		const before = nodeOf(video);

		edit(other, image, video);

		expect(nodeOf(video)).not.toBe(before);
		expect(nodeOf(video).dependsOn[PREVIOUS]?.id).toBe("img");
	});

	it("reads the assets again when they change, keeping what reads the same", () => {
		const image = element("img", "image", "a sunset");
		const speech = element("nar", "speech", "hi");
		edit(image, speech);
		const styled = nodeOf(image);
		const spoken = nodeOf(speech);

		assets = [createCanvasElement("asset_style", { text: "noir" })];
		graph = new GenerationGraph(contextNow(), graph);

		expect(nodeOf(image)).not.toBe(styled);
		expect(nodeOf(image).inputs.reads["the art style"]).toBe("noir");
		expect(nodeOf(speech)).toBe(spoken);
	});

	it("throws the same for every reader of a node that cannot be built", () => {
		const image = element("img", "image", "a sunset");
		registry = UNBUILDABLE;
		edit(image);
		const failure = `Cyclic generation dependency at "img"`;

		expect(() => nodeOf(image)).toThrow(failure);
		expect(() => nodeOf(image)).toThrow(failure);
	});
});

describe("what the plugins declare", () => {
	const image = createCanvasElement("image", { id: "img" });
	const avatar = createCanvasElement("asset_avatar", {
		attrs: { name: "Red" },
	});
	const declaring: ConnectorPlugin = {
		name: "declaring",
		reads: [
			() => ({
				"the art style": "noir",
				"the references": undefined,
				"the language": "",
			}),
		],
		dependencies: [
			() => ({ "Red's avatar": avatar, "Bob's avatar": undefined }),
		],
	};

	it("records only the values a plugin found, leaving out empty ones", () => {
		expect(pluginRecords([declaring], "reads", image, EMPTY_CONTEXT)).toEqual({
			"the art style": "noir",
		});
	});

	it("depends only on the elements a plugin found", () => {
		expect(
			pluginRecords([declaring], "dependencies", image, EMPTY_CONTEXT),
		).toEqual({
			"Red's avatar": avatar,
		});
	});

	it("refuses two plugins declaring the same label", () => {
		expect(() =>
			pluginRecords(
				[declaring, declaring],
				"dependencies",
				image,
				EMPTY_CONTEXT,
			),
		).toThrow(`Two plugins declare "Red's avatar"`);
	});
});

describe("a plugin the element switched off", () => {
	const OFF = { disabledPlugins: "art-style" };
	const styled = (text: string) => {
		assets = [asset("asset_style", { text })];
	};

	it("is not read, so a new art style leaves the element as it was", () => {
		styled("noir");
		const image = element("img", "image", "a cat", OFF);
		edit(image);
		const before = nodeOf(image);

		styled("watercolor");
		edit(image);

		expect(before.inputs.reads).not.toHaveProperty("the art style");
		expect(nodeOf(image)).toBe(before);
	});

	it("is left out of what the element is sent with", () => {
		styled("noir");
		const image = element("img", "image", "a cat", OFF);
		edit(image);

		const sent = (nodeOf(image).request.config.plugins ?? []).map(
			({ name }) => name,
		);

		expect(sent).not.toContain("art-style");
	});

	it("stales the element when it is switched off", () => {
		styled("noir");
		edit(element("img", "image", "a cat"));
		const before = nodeOf(element("img", "image", "a cat"));

		const off = element("img", "image", "a cat", OFF);
		edit(off);

		expect(nodeOf(off)).not.toBe(before);
	});
});
