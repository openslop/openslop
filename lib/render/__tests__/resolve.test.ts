import { describe, expect, it } from "vitest";
import { isPlaceholder } from "../placeholder";
import { resolveElements } from "../resolve";
import type { ContentElement } from "@/lib/canvas/types";
import type { AssetResult } from "@/lib/connectors/types";
import { element } from "@/lib/canvas/__tests__/_assets";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import { toCaption } from "@/lib/captions/word-captions";

const makeElement = (
	id: string,
	type: ContentElement["type"],
	attributes?: Record<string, string>,
) => element(id, type, "test", attributes);

const ASSET: AssetResult = {
	imageUrl: "https://example.com/asset.png",
	audioUrl: "https://example.com/asset.mp3",
	videoUrl: "https://example.com/asset.mp4",
	durationSec: 5,
};

describe("resolveElements", () => {
	it("resolves elements with results", () => {
		const elements = [
			makeElement("img1", "image"),
			makeElement("nar1", "speech"),
		];
		const results: Record<string, AssetResult | null> = {
			img1: { imageUrl: "https://example.com/img.png", durationSec: 3 },
			nar1: { audioUrl: "https://example.com/nar.mp3", durationSec: 8 },
		};

		const resolved = resolveElements(
			[scene(elements, "scene-1")],
			(id) => results[id] ?? null,
		);

		expect(resolved).toHaveLength(2);
		expect(resolved[0]).toEqual({
			id: "img1",
			type: "image",
			role: "foreground",
			layer: "visual",
			sceneId: "scene-1",
			sceneNumber: 1,
			prompt: "test",
			url: "https://example.com/img.png",
			trimDurationSec: 3,
			mediaDurationSec: 3,
			trimStartSec: 0,
			loops: 1,
			loop: false,
			volume: 10,
			motion: "none",
		});
		expect(resolved[1]).toEqual({
			id: "nar1",
			type: "speech",
			role: "overlay",
			layer: "audio",
			sceneId: "scene-1",
			sceneNumber: 1,
			prompt: "test",
			url: "https://example.com/nar.mp3",
			trimDurationSec: 8,
			mediaDurationSec: 8,
			trimStartSec: 0,
			loops: 1,
			loop: false,
			volume: 10,
			motion: "none",
		});
	});

	it("skips elements without results", () => {
		const elements = [
			makeElement("img1", "image"),
			makeElement("nar1", "speech"),
		];
		const results: Record<string, AssetResult | null> = {
			img1: { imageUrl: "https://example.com/img.png", durationSec: 3 },
			nar1: null,
		};

		const resolved = resolveElements(
			[scene(elements)],
			(id) => results[id] ?? null,
		);
		expect(resolved).toHaveLength(1);
		expect(resolved[0].id).toBe("img1");
	});

	it.each<[string, ContentElement["type"][], string[]]>([
		[
			"under speech",
			["video", "sound", "speech"],
			["video", "sound", "speech"],
		],
		["after the speech", ["speech", "video"], ["speech"]],
		[
			"when no other visual comes before the speech",
			["video", "image", "speech"],
			["image", "speech"],
		],
		["with no speech", ["video", "music"], ["music"]],
	])("keeps a visual with no result only %s", (_, types, kept) => {
		const resolved = resolveElements(
			[scene(types.map((type) => makeElement(type, type)))],
			(id) => (id === "video" ? null : ASSET),
		);
		expect(resolved.map(({ id }) => id)).toEqual(kept);
		expect(resolved.filter(isPlaceholder).map(({ id }) => id)).toEqual(
			kept.filter((id) => id === "video"),
		);
	});

	it("drops a visual with no result when its speech has none either", () => {
		const elements = [makeElement("v1", "video"), makeElement("n1", "speech")];
		expect(resolveElements([scene(elements)], () => null)).toEqual([]);
	});

	it("keeps the motion, looping and scene a video was given", () => {
		const clip = makeElement("v1", "video", {
			motion: "kenBurnsIn",
			loop: "true",
		});
		const [resolved] = resolveElements(
			[scene([], "scene-1"), scene([clip], "scene-2")],
			() => ASSET,
		);

		expect(resolved).toMatchObject({
			sceneId: "scene-2",
			sceneNumber: 2,
			loop: true,
			motion: "kenBurnsIn",
		});
	});

	it("reads loops from the attributes (default 1)", () => {
		const elements = [
			makeElement("s1", "sound", { loops: "4" }),
			makeElement("s2", "sound"),
		];
		const resolved = resolveElements([scene(elements)], () => ASSET);
		expect(resolved[0].loops).toBe(4);
		expect(resolved[1].loops).toBe(1);
	});

	it("reads volume from the attributes (default 10)", () => {
		const elements = [
			makeElement("s1", "music", { volume: "3" }),
			makeElement("s2", "music", { volume: "0" }),
			makeElement("s3", "music"),
		];
		const resolved = resolveElements([scene(elements)], () => ASSET);
		expect(resolved[0].volume).toBe(3);
		expect(resolved[1].volume).toBe(0);
		expect(resolved[2].volume).toBe(10);
	});

	describe("captions", () => {
		const heard = [toCaption("one", 0, 1), toCaption("two", 2, 3)];
		const results: Record<string, AssetResult | null> = {
			vid: {
				videoUrl: "https://example.com/v.mp4",
				durationSec: 5,
				textTimestamps: heard,
			},
			img: { imageUrl: "https://example.com/i.png", durationSec: 0 },
		};
		const getResult = (id: string) => results[id] ?? ASSET;
		const resolveOne = (visual: ContentElement) =>
			resolveElements([scene([visual])], getResult)[0];

		it("captions an element with the words on its own result", () => {
			expect(resolveOne(makeElement("vid", "video")).captions).toEqual(heard);
		});

		it("captions nothing an element has no words for", () => {
			expect(resolveOne(makeElement("img", "image")).captions).toBeUndefined();
		});
	});

	describe("trims", () => {
		it("applies a video's trims", () => {
			const [video] = resolveElements(
				[
					scene([
						makeElement("v1", "video", {
							trimStart: "1",
							trimEnd: "4",
						}),
					]),
				],
				() => ASSET,
			);
			expect(video).toMatchObject({ trimStartSec: 1, trimDurationSec: 3 });
		});
	});
});
