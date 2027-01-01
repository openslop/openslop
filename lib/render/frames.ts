// Remotion rounds seconds to frames, so every conversion rounds the same way or absolutely positioned layers drift.

export function toFrames(sec: number, fps: number): number {
	return Math.round(sec * fps);
}

export function toSeconds(frames: number, fps: number): number {
	return frames / fps;
}

export function frameSpan(
	startSec: number,
	durationSec: number,
	fps: number,
): { from: number; durationInFrames: number } {
	const from = toFrames(startSec, fps);
	return {
		from,
		durationInFrames: toFrames(startSec + durationSec, fps) - from,
	};
}

/** Times summed on the frame grid drift by a few ULPs, so comparing them allows this much. */
export const FLOAT_SLACK = 1e-6;
