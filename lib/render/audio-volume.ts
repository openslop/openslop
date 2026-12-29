import { interpolate } from "remotion";

type FadeRamp = {
	input: readonly number[];
	output: readonly number[];
};

/** Null means no envelope. interpolate() needs strictly increasing input, so a fade with no room for a plateau becomes a triangle. */
export function fadeRamp(
	durationInFrames: number,
	fadeFrames: number,
): FadeRamp | null {
	if (durationInFrames <= 1 || fadeFrames <= 0) return null;
	const edge = Math.min(fadeFrames, Math.floor((durationInFrames - 1) / 2));
	if (edge <= 0) {
		return {
			input: [0, durationInFrames / 2, durationInFrames],
			output: [0, 1, 0],
		};
	}
	return {
		input: [0, edge, durationInFrames - edge, durationInFrames],
		output: [0, 1, 1, 0],
	};
}

/** A scalar when there is no fade, so Remotion skips per-frame evaluation. */
export function audioVolume(
	multiplier: number,
	durationInFrames: number,
	fadeFrames: number,
): number | ((frame: number) => number) {
	const ramp = fadeRamp(durationInFrames, fadeFrames);
	if (!ramp) return multiplier;
	return (frame: number) =>
		interpolate(frame, ramp.input, ramp.output, {
			extrapolateLeft: "clamp",
			extrapolateRight: "clamp",
		}) * multiplier;
}
