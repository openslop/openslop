import { describe, expect, it } from "vitest";

import type { MediaItem } from "../media";
import { resolveMediaAttachments, withMediaNudge } from "../media-nudge";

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
		expect(withMediaNudge("Make a trailer", [])).toBe("Make a trailer");
	});

	it("appends one line naming a single attached file", () => {
		expect(withMediaNudge("Make a trailer", [theme])).toBe(
			"Make a trailer\n[Attached from the media library: theme (https://example.com/theme.mp3)]",
		);
	});

	it("lists several attached files separated by commas", () => {
		expect(withMediaNudge("Use these", library)).toBe(
			"Use these\n[Attached from the media library: theme (https://example.com/theme.mp3), intro (https://example.com/intro.png)]",
		);
	});
});

describe("resolveMediaAttachments", () => {
	it("resolves each URL to its library name", () => {
		expect(
			resolveMediaAttachments(library, [
				"https://example.com/intro.png",
				"https://example.com/theme.mp3",
			]),
		).toEqual([
			{ name: "intro", url: intro.url },
			{ name: "theme", url: theme.url },
		]);
	});

	it("throws for a URL missing from the library", () => {
		expect(() =>
			resolveMediaAttachments(library, ["https://example.com/new-clip.mp4"]),
		).toThrow("not in the media library");
	});
});
