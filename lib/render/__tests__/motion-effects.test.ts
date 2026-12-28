import { describe, expect, it } from "vitest";
import { coverScale, motionTransform } from "../motion-effects";
import { MOTION_EFFECTS } from "../motion-effect-names";

const ACTIVE = MOTION_EFFECTS.filter((effect) => effect !== "none");

function parseTransform(transform: string) {
	const match =
		/^translate\(([-\d.]+)%,\s*([-\d.]+)%\)\s+scale\(([-\d.]+)\)\s+rotate\(([-\d.]+)deg\)$/.exec(
			transform,
		);
	if (!match) throw new Error(`unparseable transform: ${transform}`);
	return {
		tx: parseFloat(match[1]),
		ty: parseFloat(match[2]),
		scale: parseFloat(match[3]),
		rotation: parseFloat(match[4]),
	};
}

function sampleFrames(duration: number, count: number): number[] {
	return Array.from({ length: count }, (_, i) => (i * duration) / (count - 1));
}

describe("coverScale", () => {
	it("grows linearly with translate (2·max|t|/100)", () => {
		expect(coverScale(5, 0, 0, 16 / 9)).toBeCloseTo(1.1, 10);
		expect(coverScale(0, -5, 0, 16 / 9)).toBeCloseTo(1.1, 10);
		expect(coverScale(3, -4, 0, 16 / 9)).toBeCloseTo(1.08, 10);
	});

	it("grows with rotation, scaled by aspect ratio", () => {
		const wide = coverScale(0, 0, 5, 16 / 9);
		const square = coverScale(0, 0, 5, 1);
		const cinemascope = coverScale(0, 0, 5, 2.39);
		expect(wide).toBeGreaterThan(square);
		expect(cinemascope).toBeGreaterThan(wide);
		expect(wide).toBeCloseTo(
			Math.cos((5 * Math.PI) / 180) + (16 / 9) * Math.sin((5 * Math.PI) / 180),
			10,
		);
	});

	it("treats rotation sign symmetrically", () => {
		expect(coverScale(0, 0, 4, 16 / 9)).toBe(coverScale(0, 0, -4, 16 / 9));
	});
});

describe("motionTransform — ramped effects move from start to end", () => {
	it("pushIn zoom grows across the duration", () => {
		const start = parseTransform(motionTransform("pushIn", 0, 90));
		const end = parseTransform(motionTransform("pushIn", 90, 90));
		expect(end.scale).toBeGreaterThan(start.scale);
	});

	it("pullOut zoom shrinks across the duration", () => {
		const start = parseTransform(motionTransform("pullOut", 0, 90));
		const end = parseTransform(motionTransform("pullOut", 90, 90));
		expect(end.scale).toBeLessThan(start.scale);
	});

	it("panRight tx ramps from negative to positive", () => {
		const start = parseTransform(motionTransform("panRight", 0, 90));
		const end = parseTransform(motionTransform("panRight", 90, 90));
		expect(start.tx).toBeLessThan(0);
		expect(end.tx).toBeGreaterThan(0);
	});

	it("rotateSlow rotation ramps from 0 to its peak", () => {
		const start = parseTransform(motionTransform("rotateSlow", 0, 90));
		const end = parseTransform(motionTransform("rotateSlow", 90, 90));
		expect(Math.abs(start.rotation)).toBeLessThan(0.01);
		expect(end.rotation).toBeGreaterThan(start.rotation);
	});
});

describe("motionTransform — frame boundary handling", () => {
	it("clamps frames before 0 to the start value", () => {
		expect(motionTransform("pushIn", -50, 90)).toBe(
			motionTransform("pushIn", 0, 90),
		);
	});

	it("clamps frames past duration to the end value", () => {
		expect(motionTransform("pushIn", 9999, 90)).toBe(
			motionTransform("pushIn", 90, 90),
		);
	});

	it("tolerates zero/negative duration without throwing", () => {
		for (const effect of ACTIVE) {
			expect(() => motionTransform(effect, 0, 0)).not.toThrow();
			expect(() => motionTransform(effect, 5, -10)).not.toThrow();
		}
	});
});

describe("cover invariant — the geometric guarantee", () => {
	const FRAMES = sampleFrames(90, 31);

	it.each(ACTIVE)(
		"'%s' covers the whole frame for its whole duration",
		(effect) => {
			for (const frame of FRAMES) {
				const { tx, ty, scale, rotation } = parseTransform(
					motionTransform(effect, frame, 90, 16 / 9),
				);
				expect(scale).toBeGreaterThanOrEqual(
					coverScale(tx, ty, rotation, 16 / 9),
				);
			}
		},
	);
});
