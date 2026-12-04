import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContentElement } from "@/lib/canvas/types";
import {
	createPreviousVisualPlugin,
	type ParamsWithPreviousVisual,
} from "../video/plugins/previous-visual";
import type { AssetResult, ConnectorPlugin } from "../types";
import { dependenciesOf, readsOf } from "./_plugin-ctx";

const captureFrames = vi.hoisted(() =>
	vi.fn(async (_url: string, frames: readonly string[]) =>
		frames.map((frame) => `https://img/${frame}.png`),
	),
);
vi.mock("@/lib/connectors/video/capture-frames", () => ({
	captureFrames,
}));

const declaredOn = (
	element: ContentElement,
	canvas: ContentElement[] = [image, element],
) => dependenciesOf(createPreviousVisualPlugin(), element, canvas);

const video = (attrs: Record<string, string> = {}): ContentElement => ({
	id: "video-1",
	type: "video",
	generationAttributes: attrs,
	children: [{ id: "t", text: "slow pan" }],
});

const image: ContentElement = {
	id: "img-1",
	type: "image",
	children: [{ id: "t", text: "a sunset" }],
};

const PREVIOUS_VIDEO_RESULT: Record<string, AssetResult> = {
	"the previous visual": {
		imageUrl: "https://img/poster.png",
		videoUrl: "https://vid/a.mp4",
		durationSec: 5,
	},
};

const PREVIOUS_IMAGE_RESULT: Record<string, AssetResult> = {
	"the previous visual": { imageUrl: "https://img/sunset.png", durationSec: 0 },
};

describe("previous-visual plugin", () => {
	let plugin: ConnectorPlugin<ParamsWithPreviousVisual>;

	const before = (
		params: ParamsWithPreviousVisual,
		dependencies: Record<string, AssetResult> = {},
	) => {
		if (!plugin.beforeGenerate) throw new Error("no beforeGenerate");
		return plugin.beforeGenerate(params, { dependencies });
	};

	const afterVideo = (params: ParamsWithPreviousVisual) =>
		before(params, PREVIOUS_VIDEO_RESULT);

	beforeEach(() => {
		plugin = createPreviousVisualPlugin();
	});

	describe("dependencies", () => {
		it("declares none when unlinked without a previous start frame", () => {
			expect(declaredOn(video())).toEqual({});
			expect(declaredOn(video({ continuity: "false" }))).toEqual({});
			expect(declaredOn(video({ startFrame: "https://img/a.png" }))).toEqual(
				{},
			);
		});

		it.each<Record<string, string>>([
			{ startFrame: "previous" },
			{ continuity: "true" },
		])(
			"declares the visual before the video, by document order, for %o",
			(attrs) => {
				expect(declaredOn(video(attrs))).toEqual({
					"the previous visual": "img-1",
				});
			},
		);

		it("declares none when nothing comes before the video", () => {
			expect(
				declaredOn(video({ startFrame: "previous" }), [video(), image]),
			).toEqual({});
		});
	});

	describe("reads", () => {
		const cut: ContentElement = {
			...image,
			type: "video",
			layoutAttributes: { trimEnd: "3.5" },
		};

		it("reads the last frame of the previous visual only while linked to it", () => {
			expect(
				readsOf(plugin, video({ continuity: "true" }), [cut, video()]),
			).toEqual({ "the last frame of the previous visual": "3.5" });
			expect(readsOf(plugin, video(), [cut, video()])).toEqual({});
			expect(
				readsOf(plugin, video({ startFrame: "previous" }), [image, video()]),
			).toEqual({});
		});

		it("reads no end from a previous image, which hands on the same picture however long it holds", () => {
			const held = { ...image, layoutAttributes: { trimEnd: "8" } };
			expect(
				readsOf(plugin, video({ startFrame: "previous" }), [held, video()]),
			).toEqual({});
		});
	});

	describe("beforeGenerate", () => {
		it("takes the frames from where the previous video ends", async () => {
			if (!plugin.beforeGenerate) throw new Error("no beforeGenerate");
			await plugin.beforeGenerate(
				{ prompt: "slow pan", startFrame: "previous", continuity: "true" },
				{
					dependencies: PREVIOUS_VIDEO_RESULT,
					reads: { "the last frame of the previous visual": "3.5" },
				},
			);
			expect(captureFrames).toHaveBeenCalledWith(
				"https://vid/a.mp4",
				["last"],
				3.5,
			);
			expect(captureFrames).toHaveBeenCalledWith(
				"https://vid/a.mp4",
				["first", "middle"],
				3.5,
			);
		});

		it("leaves an unlinked video with no start frame alone", async () => {
			await expect(
				before({ prompt: "slow pan", continuity: "false" }),
			).resolves.toEqual({ prompt: "slow pan", continuityFrames: [] });
		});

		it("opens on a picture by URL without a dependency", async () => {
			await expect(
				before({ prompt: "slow pan", startFrame: "https://img/a.png" }),
			).resolves.toEqual({
				prompt: "slow pan",
				frameImage: "https://img/a.png",
				continuityFrames: [],
			});
		});

		it("opens on the picture of the visual before it", async () => {
			await expect(
				before(
					{ prompt: "slow pan", startFrame: "previous" },
					PREVIOUS_IMAGE_RESULT,
				),
			).resolves.toEqual({
				prompt: "slow pan",
				frameImage: "https://img/sunset.png",
				continuityFrames: [],
			});
		});

		it("references the image before it when linked", async () => {
			await expect(
				before(
					{ prompt: "slow pan", continuity: "true" },
					PREVIOUS_IMAGE_RESULT,
				),
			).resolves.toEqual({
				prompt: "slow pan",
				continuityFrames: ["https://img/sunset.png"],
			});
		});

		it("hands on nothing when no visual comes before it", async () => {
			await expect(
				before({
					prompt: "slow pan",
					startFrame: "previous",
					continuity: "true",
				}),
			).resolves.toEqual({ prompt: "slow pan", continuityFrames: [] });
		});

		it("opens on a previous video's end alone", async () => {
			await expect(
				afterVideo({ prompt: "slow pan", startFrame: "previous" }),
			).resolves.toEqual({
				prompt: "slow pan",
				frameImage: "https://img/last.png",
				continuityFrames: [],
			});
			expect(captureFrames).toHaveBeenCalledWith(
				"https://vid/a.mp4",
				["last"],
				undefined,
			);
		});

		it("carries on from a previous video's beginning and middle when linked", async () => {
			await expect(
				afterVideo({
					prompt: "slow pan",
					continuity: "true",
				}),
			).resolves.toEqual({
				prompt: "slow pan",
				continuityFrames: ["https://img/first.png", "https://img/middle.png"],
			});
		});

		it("opens on the end and references the beginning and middle when linked", async () => {
			await expect(
				afterVideo({
					prompt: "slow pan",
					startFrame: "previous",
					continuity: "true",
				}),
			).resolves.toEqual({
				prompt: "slow pan",
				frameImage: "https://img/last.png",
				continuityFrames: ["https://img/first.png", "https://img/middle.png"],
			});
		});

		it("references the beginning and middle while opening on an uploaded picture", async () => {
			await expect(
				afterVideo({
					prompt: "slow pan",
					startFrame: "https://img/a.png",
					continuity: "true",
				}),
			).resolves.toEqual({
				prompt: "slow pan",
				frameImage: "https://img/a.png",
				continuityFrames: ["https://img/first.png", "https://img/middle.png"],
			});
		});

		it("fails loudly when the previous visual made no picture", async () => {
			await expect(
				before(
					{ prompt: "slow pan", startFrame: "previous" },
					{
						"the previous visual": {
							audioUrl: "https://a/x.mp3",
							durationSec: 3,
						},
					},
				),
			).rejects.toThrow(/no picture/);
		});
	});
});
