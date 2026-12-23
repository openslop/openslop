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

describe("withMediaNudge", () => {
	it("leaves a message without media unchanged", () => {
		expect(withMediaNudge("Make a trailer", [])).toBe("Make a trailer");
	});

	it("names every attached file under the message", () => {
		const nudged = withMediaNudge("Use these", [theme, intro]);

		expect(nudged.startsWith("Use these\n")).toBe(true);
		expect(nudged).toContain("theme");
		expect(nudged).toContain("intro");
	});
});
