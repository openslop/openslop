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
	it("estimates each line from its words and skips everything that isn't spoken", () => {
		const nodes = [
			scene(
				element("n", "speech", words(90)),
				element("i", "image", "A dark forest."),
			),
			scene(element("c", "speech", words(3))),
		];

		expect(estimateSpeechLengths(nodes)).toEqual([
			{ id: "n", words: 90, seconds: 30 },
			{ id: "c", words: 3, seconds: 1 },
		]);
	});

	it("counts the words of a line written without spaces", () => {
		const [unspaced, spaced] = estimateSpeechLengths([
			scene(
				element("n", "speech", "我们今天去学校"),
				element("c", "speech", "我们 今天 去 学校"),
			),
		]);

		expect(spaced.words).toBeGreaterThan(1);
		expect(unspaced.words).toBe(spaced.words);
	});

	it("counts a blank line as no words", () => {
		expect(
			estimateSpeechLengths([scene(element("n", "speech", "  "))]),
		).toEqual([{ id: "n", words: 0, seconds: 0 }]);
	});
});
