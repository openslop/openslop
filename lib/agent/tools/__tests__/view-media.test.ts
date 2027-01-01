import { expect, it } from "vitest";
import { SLOPPY_TOOLS } from "../registry";

const FOX = "https://cdn.example/fox.png";
const RIVER_SHEET_1 = "https://cdn.example/river-sheet-1.jpg";
const RIVER_SHEET_2 = "https://cdn.example/river-sheet-2.jpg";

it("shows the model every picture of every file it looks at", async () => {
	const shown = await SLOPPY_TOOLS.view_media.toModelOutput?.({
		toolCallId: "call-1",
		input: {
			files: [{ url: FOX }, { url: "https://cdn.example/river.mp4" }],
		},
		output: [
			{ name: "fox", durationSec: 0, images: [{ url: FOX }], words: [] },
			{
				name: "river",
				durationSec: 6,
				images: [],
				video: {
					contactSheets: [{ url: RIVER_SHEET_1 }, { url: RIVER_SHEET_2 }],
					lastFrameUrl: "https://cdn.example/river-last.jpg",
				},
				words: [],
			},
		],
	});

	expect(shown).toMatchObject({
		type: "content",
		value: [
			{ type: "text" },
			{ type: "file", data: { url: new URL(FOX) } },
			{ type: "file", data: { url: new URL(RIVER_SHEET_1) } },
			{ type: "file", data: { url: new URL(RIVER_SHEET_2) } },
		],
	});
});

it("shows requested full-size frames with their times and URLs", async () => {
	const FRAME_URL = "https://cdn.example/river-frame-2.5.jpg";
	const shown = await SLOPPY_TOOLS.view_media.toModelOutput?.({
		toolCallId: "call-2",
		input: {
			files: [{ url: "https://cdn.example/river.mp4", at: [2.5] }],
		},
		output: [
			{
				name: "river",
				durationSec: 6,
				images: [],
				video: { frames: [{ atSec: 2.5, url: FRAME_URL }] },
				words: [],
			},
		],
	});

	expect(shown).toMatchObject({
		type: "content",
		value: [
			{
				type: "text",
				text: `river\n6.00s long\nframe at 2.50s: ${FRAME_URL}`,
			},
			{ type: "file", data: { url: new URL(FRAME_URL) } },
		],
	});
});
