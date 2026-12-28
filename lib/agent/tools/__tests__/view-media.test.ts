import { expect, it } from "vitest";
import { SLOPPY_TOOLS } from "../registry";

const FOX = "https://cdn.example/fox.png";
const RIVER_START = "https://cdn.example/river-start.jpg";
const RIVER_END = "https://cdn.example/river-end.jpg";

it("shows the model every picture of every file it looks at", async () => {
	const shown = await SLOPPY_TOOLS.view_media.toModelOutput?.({
		toolCallId: "call-1",
		input: { urls: [FOX, "https://cdn.example/river.mp4"] },
		output: [
			{ name: "fox", durationSec: 0, images: [{ url: FOX }], words: [] },
			{
				name: "river",
				durationSec: 6,
				images: [
					{ url: RIVER_START, times: [0, 1, 2] },
					{ url: RIVER_END, times: [3, 4, 5, 6] },
				],
				words: [],
			},
		],
	});

	expect(shown).toMatchObject({
		type: "content",
		value: [
			{ type: "text" },
			{ type: "file", data: { url: new URL(FOX) } },
			{ type: "file", data: { url: new URL(RIVER_START) } },
			{ type: "file", data: { url: new URL(RIVER_END) } },
		],
	});
});
