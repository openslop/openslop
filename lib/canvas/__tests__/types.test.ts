import { describe, expect, it } from "vitest";
import { isKindCaptionable } from "../types";

describe("isKindCaptionable", () => {
	it("captions video and audio files, never images", () => {
		expect(isKindCaptionable("video")).toBe(true);
		expect(isKindCaptionable("audio")).toBe(true);
		expect(isKindCaptionable("image")).toBe(false);
	});
});
