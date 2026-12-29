import { describe, expect, it } from "vitest";
import { parseReferenceImages } from "../reference-images";

describe("parseReferenceImages", () => {
	it("distinguishes an absent attribute from an empty one", () => {
		expect(parseReferenceImages(undefined)).toBeUndefined();
		expect(parseReferenceImages("")).toEqual([]);
	});

	it("trims entries and drops blanks", () => {
		expect(parseReferenceImages(" a.png , ,b.png ")).toEqual([
			"a.png",
			"b.png",
		]);
	});
});
