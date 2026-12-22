// zoomBlur and zoomInOut are excluded — both rely on the HTML-in-canvas API
// (chrome://flags/#canvas-draw-element), which isn't enabled in stable browsers.
export const TRANSITION_TYPES = [
	"none",
	"fade",
	"slide",
	"wipe",
	"flip",
	"clockWipe",
	"iris",
] as const;

export type TransitionType = (typeof TRANSITION_TYPES)[number];

export const DEFAULT_TRANSITION: TransitionType = "none";
const TRANSITION_DURATION_SEC = 0.4;

/**
 * How far consecutive scenes overlap. A cut has nothing to cross-fade, so its
 * scenes abut and play for exactly as long as they say they do.
 */
export const transitionOverlapSec = (type: TransitionType): number =>
	type === "none" ? 0 : TRANSITION_DURATION_SEC;
