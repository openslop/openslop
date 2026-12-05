import { describe, expect, it } from "vitest";
import { element } from "@/lib/canvas/__tests__/_assets";
import { SCENE_TYPE } from "@/lib/canvas/types";
import { targetElements } from "../generate";

const scene = (id: string, ...children: ReturnType<typeof element>[]) => ({
	id,
	type: SCENE_TYPE,
	children,
});

const DOCUMENT = [
	scene("s1", element("a", "image", "a cat"), element("b", "speech", "hi")),
	scene("s2", element("c", "video", "it runs")),
];

const ids = (found: { id: string }[]) => found.map(({ id }) => id);

describe("targetElements", () => {
	it("takes every scene's elements for the project", () => {
		expect(ids(targetElements(DOCUMENT, { scope: "project" }))).toEqual([
			"a",
			"b",
			"c",
		]);
	});

	it("takes one scene's elements by its number", () => {
		expect(ids(targetElements(DOCUMENT, { scope: "scene", scene: 2 }))).toEqual(
			["c"],
		);
	});

	it("takes the elements named, in the order named", () => {
		expect(
			ids(targetElements(DOCUMENT, { scope: "elements", ids: ["c", "a"] })),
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
