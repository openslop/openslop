import { describe, expect, it } from "vitest";
import { references, stored } from "@/lib/canvas/__tests__/_assets";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { createReferenceImagesPlugin } from "@/lib/connectors/image/plugins/reference-images";
import { pluginCtx, readsOf } from "./_plugin-ctx";

const plugin = createReferenceImagesPlugin();

const image = (attrs: Record<string, string> = {}) =>
	createCanvasElement("image", { id: "el", attrs });

const OWN = `${stored("own.png")}, ${stored("two.png")}`;

describe("createReferenceImagesPlugin", () => {
	const STORE = "https://img/store.png";

	it.each([
		["adds no images with none anywhere", {}, {}, [], { referenceImages: [] }],
		[
			"uses the project's images",
			{},
			{},
			[references(stored("a.png"), stored("b.png"))],
			{ referenceImages: [stored("a.png"), stored("b.png")] },
		],
		[
			"uses the element's override in place of the project's images",
			{},
			{ referenceImagesOverride: OWN },
			[references(STORE)],
			{ referenceImages: [stored("own.png"), stored("two.png")] },
		],
		[
			"generates with no images on an empty override",
			{},
			{ referenceImagesOverride: "" },
			[references(STORE)],
			{ referenceImages: [] },
		],
	])("%s", (_, own, attrs, canvas, expected) => {
		const ctx = pluginCtx({ reads: readsOf(plugin, image(attrs), canvas) });
		if (!plugin.beforeGenerate) throw new Error("no beforeGenerate");

		expect(
			plugin.beforeGenerate({ prompt: "a cat", ...own, ...attrs }, ctx),
		).toEqual({ prompt: "a cat", ...expected });
	});

	it("reads the project's references only while inheriting them", () => {
		const held = references(stored("a.png"));

		expect(readsOf(plugin, image(), [held])).toEqual({
			"the reference images": stored("a.png"),
		});
		expect(
			readsOf(plugin, image({ referenceImagesOverride: OWN }), [held]),
		).toEqual({});
	});
});
