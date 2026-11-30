import { describe, expect, it } from "vitest";

import type { MediaItem } from "../media";
import { withMediaNudge } from "../media-nudge";

const theme: MediaItem = {
	name: "theme",
	kind: "audio",
	url: "https://example.com/theme.mp3",
};
const intro: MediaItem = {
	name: "intro",
	kind: "image",
	url: "https://example.com/intro.png",
};
const library = [theme, intro];

describe("withMediaNudge", () => {
	it("leaves a message without media unchanged", () => {
		expect(withMediaNudge("Make a trailer", library, [])).toBe(
			"Make a trailer",
		);
	});

	it("appends one line naming a single attached file", () => {
		expect(withMediaNudge("Make a trailer", library, [theme.url])).toBe(
			"Make a trailer\n[Attached from the media library: theme (https://example.com/theme.mp3)]",
		);
	});

	it("lists several attached files separated by commas", () => {
		expect(withMediaNudge("Use these", library, [intro.url, theme.url])).toBe(
			"Use these\n[Attached from the media library: theme (https://example.com/theme.mp3), intro (https://example.com/intro.png)]",
		);
	});

	it("skips files no longer in the library", () => {
		expect(withMediaNudge("Make a trailer", [], [theme.url])).toBe(
			"Make a trailer",
		);
	});
});
