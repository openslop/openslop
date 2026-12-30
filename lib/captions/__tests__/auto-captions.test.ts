import { describe, expect, it, vi } from "vitest";
import type { ContentType } from "@/lib/canvas/types";
import { DEFAULT_MODELS } from "@/lib/connectors/models";
import type { AssetResult } from "@/lib/connectors/types";
import {
	versionOf,
	type ElementGeneration,
} from "@/lib/generation/element-generation";
import {
	readyGeneration,
	generationOf,
} from "@/lib/generation/__tests__/_generations";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { element as scriptElement } from "@/lib/canvas/__tests__/_assets";
import {
	autoCaptionElements,
	captionElements,
	planCaptions,
	withoutCaptions,
} from "../auto-captions";
import { captionsNodeId } from "../captions-job";
import { toCaption } from "../word-captions";

const heardAgain = [toCaption("hello", 0, 1)];

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: async () => ({
		durationSec: 2,
		textTimestamps: heardAgain,
	}),
}));

const spoken = { audioUrl: "https://example.com/a.wav", durationSec: 2 };
const words = [toCaption("hi", 0, 1)];
const captioned = {
	...spoken,
	textTimestamps: words,
	originalTextTimestamps: words,
};
const edited = { ...captioned, textTimestamps: [toCaption("hey", 0, 1)] };

const generating = { state: "generating", startedAt: 1 } as const;

const generations: Record<string, ElementGeneration> = {
	fresh: readyGeneration(spoken),
	captioned: readyGeneration(captioned),
	edited: readyGeneration(edited),
	generating: readyGeneration(spoken, {}, generating),
	captioning: readyGeneration(spoken),
	[captionsNodeId("captioning")]: generationOf(undefined, { state: "queued" }),
	picture: readyGeneration({
		imageUrl: "https://example.com/p.png",
		durationSec: 0,
	}),
};

const getGeneration = (id: string): ElementGeneration =>
	generations[id] ?? generationOf();

const element = (id: string, type: ContentType = "speech") => ({ id, type });

const plan = (elements: ReturnType<typeof element>[]) => {
	const { ready, skipped } = planCaptions(elements, getGeneration);
	return { ready: ready.map(({ id }) => id), skipped };
};

describe("autoCaptionElements", () => {
	it("gives every element in the scenes whose type shows captions, except music", () => {
		const nodes = [
			{
				id: "s1",
				type: "scene" as const,
				children: [
					scriptElement("n1", "speech"),
					scriptElement("p1", "image"),
					scriptElement("v1", "video"),
					scriptElement("m1", "music"),
					scriptElement("fx1", "sound"),
				],
			},
		];
		expect(autoCaptionElements(nodes).map(({ id }) => id)).toEqual([
			"n1",
			"v1",
		]);
	});
});

describe("withoutCaptions", () => {
	it("keeps only the elements that have no words yet", () => {
		expect(
			withoutCaptions(
				[element("fresh"), element("captioned"), element("edited")],
				(id) => versionOf(getGeneration(id))?.result ?? null,
			).map(({ id }) => id),
		).toEqual(["fresh"]);
	});
});

describe("planCaptions", () => {
	it("captions an element that has a result and no words yet", () => {
		expect(plan([element("fresh")])).toEqual({ ready: ["fresh"], skipped: [] });
	});

	it("redoes captions an element already has", () => {
		expect(plan([element("captioned")])).toEqual({
			ready: ["captioned"],
			skipped: [],
		});
	});

	it.each([
		["ungenerated", "isn't generated yet"],
		["generating", "is still generating"],
		["captioning", "is already being captioned"],
		["edited", "has hand-edited captions"],
	])("skips %s: it %s", (id, reason) => {
		expect(plan([element(id)])).toEqual({
			ready: [],
			skipped: [{ id, reason }],
		});
	});

	it("skips an element whose type never shows captions", () => {
		expect(plan([element("picture", "image")])).toEqual({
			ready: [],
			skipped: [{ id: "picture", reason: "never shows captions" }],
		});
	});
});

describe("captionElements", () => {
	it("captions what it can and leaves hand-edited words alone", async () => {
		const queue = new GenerationQueue();
		const restore = (elementId: string, result: AssetResult) =>
			queue.restoreVersion({
				elementId,
				inputs: inputsFor(""),
				result,
				elementType: "speech",
				pinned: false,
			});
		restore("fresh", spoken);
		restore("edited", edited);

		const report = captionElements(
			queue,
			[element("fresh"), element("edited")],
			{
				model: DEFAULT_MODELS.captions,
				projectId: "project-1",
				language: "auto",
			},
		);
		await vi.waitFor(() =>
			expect(queue.getResult("fresh")?.textTimestamps).toEqual(heardAgain),
		);

		expect(report.queued).toEqual(["fresh"]);
		expect(queue.getResult("edited")?.textTimestamps).toEqual(
			edited.textTimestamps,
		);
	});
});
