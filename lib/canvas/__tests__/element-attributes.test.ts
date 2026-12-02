import { describe, expect, it } from "vitest";
import {
	getTrimEnd,
	getTrimStart,
	flatAttributes,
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
	it("joins raw layout attribute values in LAYOUT_ATTRIBUTE_KEYS order", () => {
		expect(
			layoutAttributeSignature(
				el({
					loops: "2",
					volume: "5",
					motion: "kenBurnsIn",
				}),
			),
		).toBe("2::5:kenBurnsIn:::");
	});

	it("uses empty segments for absent attributes (raw, uncoerced)", () => {
		expect(layoutAttributeSignature(el())).toBe("::::::");
		expect(layoutAttributeSignature(el({ loops: "0" }))).toBe("0::::::");
		expect(layoutAttributeSignature(el({ volume: "10" }))).toBe("::10::::");
		expect(layoutAttributeSignature(el({ motion: "shake" }))).toBe(
			":::shake:::",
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
