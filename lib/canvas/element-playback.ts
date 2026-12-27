import {
	DEFAULT_MOTION,
	MOTION_EFFECTS,
	type MotionEffect,
} from "@/lib/render/motion-effect-names";
import { VOLUME, flatAttributes, volumeToGain } from "./element-attributes";
import { elementSchema } from "./element-connector";
import {
	DEFAULT_LOOPS,
	isToggleOn,
	type CanvasElement,
	type ContentElement,
} from "./types";

/** What the element plays with: its own valid values over its schema's defaults, as a reload resolves them. */
const played = (element: CanvasElement): Record<string, string | undefined> =>
	elementSchema(element).resolve(flatAttributes(element));

/** An element without a volume setting plays as recorded. */
export const getVolume = (element: CanvasElement): number =>
	Number(played(element).volume ?? VOLUME.max);

/** The gain an element's audio plays at, the same in its previews as in the player and render. */
export const getVolumeGain = (element: CanvasElement): number =>
	volumeToGain(getVolume(element));

export const getLoop = (element: ContentElement): boolean =>
	isToggleOn(played(element).loop);

export const getLoops = (element: ContentElement): number =>
	Number(played(element).loops ?? DEFAULT_LOOPS);

export function getMotion(element: ContentElement): MotionEffect {
	const { motion } = played(element);
	return MOTION_EFFECTS.find((effect) => effect === motion) ?? DEFAULT_MOTION;
}

export const getDuration = (element: ContentElement): number =>
	Number(played(element).duration);
