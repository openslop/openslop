import { describe, expect, it } from "vitest";
import { activeMedia, isMediaOn, mergeNeeds } from "../media-needs";
import { FORMAT_TYPES, formatTypesFor } from "../format-types";

const needsOf = (...ids: string[]) =>
	mergeNeeds(formatTypesFor(ids).map(({ needs }) => needs));

describe("mergeNeeds", () => {
	it("lists every media, optional where no pick asks for it", () => {
		expect(needsOf("stickman-explainers")).toEqual({
			text: "required",
			images: "required",
			videos: "optional",
			speech: "required",
			music: "optional",
			sound: "optional",
		});
	});

	it("keeps the strongest level any pick asks for", () => {
		const needs = needsOf("micro-dramas", "ugc-ads");
		expect(needs.speech).toBe("required");
		expect(needs.music).toBe("required");
		expect(needs.images).toBe("optional");
	});

	it("asks for the script on every format type", () => {
		for (const { id } of FORMAT_TYPES)
			expect(needsOf(id).text, id).toBe("required");
	});
});

describe("isMediaOn", () => {
	it("starts required and recommended on and optional off, until switched", () => {
		expect(isMediaOn("required", undefined)).toBe(true);
		expect(isMediaOn("required", false)).toBe(false);
		expect(isMediaOn("recommended", undefined)).toBe(true);
		expect(isMediaOn("optional", undefined)).toBe(false);
		expect(isMediaOn("recommended", false)).toBe(false);
		expect(isMediaOn("optional", true)).toBe(true);
	});
});

describe("activeMedia", () => {
	it("lists the media that are on, in setup order", () => {
		expect(activeMedia(needsOf("bedtime-stories"), { sound: false })).toEqual([
			"text",
			"images",
			"speech",
			"music",
		]);
	});
});
