import { describe, expect, it } from "vitest";
import {
	getTrimEnd,
	getTrimStart,
	flatAttributes,
	LAYOUT_ATTRIBUTE_KEYS,
	layoutAttributeSignature,
	splitAttributes,
	volumeToGain,
} from "../element-attributes";
import { gainToDb } from "@/lib/render/gain-taper";
import { element } from "./_assets";

const el = (attributes: Record<string, string> = {}) =>
	element("e1", "music", "", attributes);

describe("splitAttributes", () => {
	it("sorts layout keys out of what the generator sees", () => {
		expect(
			splitAttributes({
				style: "ink",
				volume: "5",
				motion: "pan",
				loops: "2",
			}),
		).toEqual({
			generationAttributes: { style: "ink" },
			layoutAttributes: {
				volume: "5",
				motion: "pan",
				loops: "2",
			},
		});
	});

	it("round-trips through flatAttributes", () => {
		const attributes = { style: "ink", volume: "5" };
		expect(flatAttributes(splitAttributes(attributes))).toEqual(attributes);
	});
});

describe("volumeToGain", () => {
	const toDb = (volume: number) => gainToDb(volumeToGain(volume));

	it("is silent at 0 and unity gain at 10", () => {
		expect(volumeToGain(0)).toBe(0);
		expect(volumeToGain(10)).toBe(1);
	});

	it("follows a 3 dB per step taper", () => {
		expect(toDb(1)).toBeCloseTo(-27);
		expect(toDb(5)).toBeCloseTo(-15);
	});
});

describe("layoutAttributeSignature", () => {
	it.each(LAYOUT_ATTRIBUTE_KEYS)("changes when %s changes", (key) => {
		expect(layoutAttributeSignature(el({ [key]: "1" }))).not.toBe(
			layoutAttributeSignature(el({ [key]: "2" })),
		);
	});

	it("tells a value on one layout attribute from the same value on another", () => {
		expect(layoutAttributeSignature(el({ loops: "2" }))).not.toBe(
			layoutAttributeSignature(el({ volume: "2" })),
		);
	});
});

describe("trim attributes", () => {
	it("reads an unset or invalid trim as none", () => {
		expect(getTrimStart(el())).toBe(0);
		expect(getTrimStart(el({ trimStart: "-1" }))).toBe(0);
		expect(getTrimEnd(el())).toBeUndefined();
		expect(getTrimEnd(el({ trimEnd: "nope" }))).toBeUndefined();
	});

	it("reads valid seconds", () => {
		expect(getTrimStart(el({ trimStart: "1.25" }))).toBe(1.25);
		expect(getTrimEnd(el({ trimEnd: " 4 " }))).toBe(4);
	});
});
