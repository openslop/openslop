import { describe, expect, it } from "vitest";
import { element, labels } from "@/lib/canvas/__tests__/_assets";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import { targetElements } from "../generate";

const DOCUMENT = [
	scene([element("a", "image", "a cat"), element("b", "speech", "hi")], "s1"),
	scene([element("c", "video", "it runs")], "s2"),
];

describe("targetElements", () => {
	it("takes every scene's elements for the project", () => {
		expect(labels(targetElements(DOCUMENT, { scope: "project" }))).toEqual([
			"a",
			"b",
			"c",
		]);
	});

	it("takes one scene's elements by its number", () => {
		expect(
			labels(targetElements(DOCUMENT, { scope: "scene", scene: 2 })),
		).toEqual(["c"]);
	});

	it("takes the elements named, in the order named", () => {
		expect(
			labels(targetElements(DOCUMENT, { scope: "elements", ids: ["c", "a"] })),
		).toEqual(["c", "a"]);
	});

	it("fails loudly for a scene or element the document lacks", () => {
		expect(() =>
			targetElements(DOCUMENT, { scope: "scene", scene: 3 }),
		).toThrow("There is no scene 3");
		expect(() =>
			targetElements(DOCUMENT, { scope: "elements", ids: ["zz"] }),
		).toThrow("zz is not an element that generates media");
	});
});
