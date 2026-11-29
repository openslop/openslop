import { interpolate } from "remotion";
import { fadeRamp } from "./fade-ramp";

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
