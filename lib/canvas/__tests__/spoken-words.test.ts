import { describe, expect, it } from "vitest";
import type { ContentElement, Scene } from "../types";
import { estimateSpeechLengths } from "../spoken-words";
import { element } from "./_assets";

const words = (count: number) => Array(count).fill("word").join(" ");

const scene = (...children: ContentElement[]): Scene => ({
	id: "s",
	type: "scene",
	children,
});

describe("estimateSpeechLengths", () => {
	it("estimates each line from its words and the pause after it, and skips everything that isn't spoken", () => {
		const nodes = [
			scene(
				element("n", "speech", words(90)),
				element("i", "image", "A dark forest."),
			),
			scene(element("c", "speech", words(3))),
		];

		expect(estimateSpeechLengths(nodes)).toEqual([
			{ id: "n", words: 90, seconds: 31 },
			{ id: "c", words: 3, seconds: 2 },
		]);
	});

	it("counts a blank line as no words", () => {
		expect(
			estimateSpeechLengths([scene(element("n", "speech", "  "))]),
		).toEqual([{ id: "n", words: 0, seconds: 1 }]);
	});
});
