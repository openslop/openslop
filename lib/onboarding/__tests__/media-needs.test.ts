import { describe, expect, it } from "vitest";
import { activeMedia, mergeNeeds } from "../media-needs";
import { FORMAT_TYPES, formatTypesFor } from "../format-types";

const needsOf = (...ids: string[]) =>
	mergeNeeds(formatTypesFor(ids).map(({ needs }) => needs));

describe("mergeNeeds", () => {
	it("keeps the strongest level any pick asks for", () => {
		const needs = needsOf("micro-dramas", "ugc-ads");
		expect(needs.speech).toBe("required");
		expect(needs.music).toBe("required");
		expect(needs.image).toBe("optional");
	});

	it("asks for the script on every format type", () => {
		for (const { id } of FORMAT_TYPES)
			expect(needsOf(id).text, id).toBe("required");
	});
});

describe("activeMedia", () => {
	it("lists the media that are on, in setup order", () => {
		expect(
			activeMedia(needsOf("bedtime-stories"), { sound: false, video: true }),
		).toEqual(["text", "image", "video", "speech", "music"]);
	});
});
