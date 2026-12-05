import { describe, expect, it } from "vitest";
import type { Sequence } from "@/lib/render/types";
import { elementStartFrame } from "../seek-to-element";

const at = (...starts: Array<[string, number]>): Sequence[] =>
	starts.map(([id, start]) => ({
		element: { id } as Sequence["element"],
		start,
		duration: 2,
		minDuration: 1,
	}));

const fps = 24;

describe("elementStartFrame", () => {
	it("seeks to the element's sequence start, in frames at the layout's fps", () => {
		const series = at(["a", 0], ["b", 2.5], ["c", 9]);
		expect(elementStartFrame("b", { series, sequences: {}, fps })).toBe(60);
	});

	it("finds audio elements laid outside the series, at their first copy", () => {
		const sequences = { music: at(["music", 1], ["music", 5]) };
		expect(
			elementStartFrame("music", { series: at(["a", 0]), sequences, fps }),
		).toBe(24);
	});

	it("an element with nothing generated has no sequence, so the click does nothing", () => {
		const series = at(["a", 0], ["b", 2.5]);
		expect(
			elementStartFrame("missing", { series, sequences: {}, fps }),
		).toBeNull();
	});
});
