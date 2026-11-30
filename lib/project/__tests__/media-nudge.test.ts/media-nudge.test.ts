import { describe, expect, it } from "vitest";

import {
	resolveMediaAttachments,
	withMediaNudge,
	type MediaAttachment,
} from "../media-nudge";

const theme: MediaAttachment = {
	name: "theme.mp3",
	url: "https://example.com/theme.mp3",
};
const intro: MediaAttachment = {
	name: "intro.png",
	url: "https://example.com/intro.png",
};
const library = [theme, intro];

describe("withMediaNudge", () => {
	it("leaves a message without media unchanged", () => {
		expect(withMediaNudge("Make a trailer", [])).toBe("Make a trailer");
	});

	it("appends one line naming a single attached file", () => {
		expect(withMediaNudge("Make a trailer", [theme])).toBe(
			"Make a trailer\n[Attached from the media library: theme.mp3 (https://example.com/theme.mp3)]",
		);
	});

	it("lists several attached files separated by commas", () => {
		expect(withMediaNudge("Use these", library)).toBe(
			"Use these\n[Attached from the media library: theme.mp3 (https://example.com/theme.mp3), intro.png (https://example.com/intro.png)]",
		);
	});
});

describe("resolveMediaAttachments", () => {
	it("resolves each URL to its stored library name", () => {
		expect(
			resolveMediaAttachments(library, [
				"https://example.com/intro.png",
				"https://example.com/theme.mp3",
			]),
		).toEqual([intro, theme]);
	});

	it("falls back to the file name when the URL is not in the library", () => {
		expect(
			resolveMediaAttachments(library, ["https://example.com/new-clip.mp4"]),
		).toEqual([
			{ name: "new-clip.mp4", url: "https://example.com/new-clip.mp4" },
		]);
	});
});
