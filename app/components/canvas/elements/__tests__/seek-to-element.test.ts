import { describe, expect, it } from "vitest";
import type { RenderLayout, Sequence } from "@/lib/render/types";
import { elementStartFrame } from "../seek-to-element";

const series = (...starts: Array<[string, number]>): Sequence[] =>
	starts.map(([id, start]) => ({
		element: { id } as Sequence["element"],
		start,
		duration: 2,
		minDuration: 1,
	}));

const layout = (list: Sequence[]): RenderLayout =>
	({
		series: list,
		sequences: {},
		fps: 24,
		width: 1920,
		height: 1080,
		totalDurationSec: 60,
		totalFrames: 1440,
		transitionDurationSec: 0.5,
	}) as unknown as RenderLayout;

describe("elementStartFrame (issue 1693)", () => {
	it("seeks to the element's sequence start, in frames at the layout's fps", () => {
		expect(
			elementStartFrame("b", layout(series(["a", 0], ["b", 2.5], ["c", 9]))),
		).toBe(60);
	});

	it("an element with nothing generated has no sequence, so the click does nothing", () => {
		expect(
			elementStartFrame("missing", layout(series(["a", 0], ["b", 2.5]))),
		).toBeNull();
		expect(elementStartFrame("a", layout([]))).toBeNull();
	});

	it("a start outside the layout is clamped inside it", () => {
		expect(elementStartFrame("b", layout(series(["b", 120])))).toBe(1440);
		expect(elementStartFrame("b", layout(series(["b", -5])))).toBe(0);
	});
});
