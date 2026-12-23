/** Kept free of Remotion so attributes and Sloppy's tools can read it without bundling the renderer. */
export const MOTION_EFFECTS = [
	"none",
	"kenBurnsIn",
	"kenBurnsOut",
	"pushIn",
	"pullOut",
	"panLeft",
	"panRight",
	"tiltUp",
	"tiltDown",
	"handheldDrift",
	"shake",
	"pulse",
	"rotateSlow",
] as const;

export type MotionEffect = (typeof MOTION_EFFECTS)[number];
export type ActiveMotionEffect = Exclude<MotionEffect, "none">;

export const DEFAULT_MOTION: MotionEffect = "none";

const MOTION_SET: ReadonlySet<string> = new Set(MOTION_EFFECTS);

export function isMotionEffect(value: unknown): value is MotionEffect {
	return typeof value === "string" && MOTION_SET.has(value);
}
