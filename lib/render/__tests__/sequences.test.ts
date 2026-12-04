import { describe, expect, it } from "vitest";
import {
	extensionDuration,
	playingElementIds,
	totalDuration,
} from "../sequences";
import type { ResolvedElement, Sequence } from "../types";

describe("extensionDuration", () => {
	const scene = { minDuration: 8 };

	it("extends a video trimmed under its scene's speech", () => {
		expect(extensionDuration(scene, 3)).toBe(5);
	});

	it("has none once the video outruns its speech", () => {
		expect(extensionDuration(scene, 10)).toBe(0);
	});
});

describe("totalDuration", () => {
	it("runs what plays and its extension", () => {
		expect(totalDuration({ duration: 3, minDuration: 8 })).toBe(8);
		expect(totalDuration({ duration: 10, minDuration: 8 })).toBe(10);
	});
});

describe("playingElementIds", () => {
	const at = (id: string, start: number, duration: number): Sequence => ({
		element: { id } as ResolvedElement,
		start,
		duration,
		minDuration: 0,
	});
	const layout = {
		fps: 10,
		series: [at("shot-1", 0, 2), at("shot-2", 2, 2)],
		sequences: { speech: [at("line", 1, 2)], music: [at("bed", 0, 4)] },
	};

	it("lists every element under the frame, on any track", () => {
		expect(playingElementIds(layout, 15)).toEqual(["shot-1", "line", "bed"]);
	});

	it("hands the boundary frame to what starts there", () => {
		expect(playingElementIds(layout, 20)).toEqual(["shot-2", "line", "bed"]);
	});

	it("keeps a shot playing through its slot's extension", () => {
		const extended = {
			...layout,
			series: [{ ...at("shot-1", 0, 2), minDuration: 3 }],
		};
		expect(playingElementIds(extended, 25)).toEqual(["shot-1", "line", "bed"]);
	});

	it("lists nothing past the end", () => {
		expect(playingElementIds(layout, 40)).toEqual([]);
	});
});
