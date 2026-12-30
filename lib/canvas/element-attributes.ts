import omit from "lodash/omit";
import pick from "lodash/pick";
import {
	VOLUME_OPTIONS,
	type ContentElement,
	type SplitAttributes,
} from "./types";
import { clamp } from "@/lib/utils";
import { positionToGain } from "../render/gain-taper";

/** Raw attribute keys omitted from generation inputs. */
export const LAYOUT_ATTRIBUTE_KEYS: readonly string[] = [
	"loops",
	"loop",
	"volume",
	"motion",
	"trimStart",
	"trimEnd",
];

export const isLayoutAttribute = (key: string): boolean =>
	LAYOUT_ATTRIBUTE_KEYS.includes(key);

export const splitAttributes = (
	attributes: Record<string, string>,
): SplitAttributes => ({
	generationAttributes: omit(attributes, LAYOUT_ATTRIBUTE_KEYS),
	layoutAttributes: pick(attributes, LAYOUT_ATTRIBUTE_KEYS),
});

export const flatAttributes = (element: SplitAttributes) => ({
	...element.generationAttributes,
	...element.layoutAttributes,
});

export const boundsOf = (options: readonly string[]) => {
	const values = options.map(Number);
	return { min: Math.min(...values), max: Math.max(...values) };
};

export const VOLUME = boundsOf(VOLUME_OPTIONS);

/** Converts the 0–10 authoring scale to the 0–1 gain players expect. */
export function volumeToGain(volume: number): number {
	return positionToGain(volume / VOLUME.max);
}

export const parseNumber = (raw: string | undefined): number | undefined => {
	const text = raw?.trim();
	const value = text ? Number(text) : NaN;
	return Number.isFinite(value) ? value : undefined;
};

export function clampedNumber(
	raw: string | undefined,
	{ min, max = Infinity }: { min: number; max?: number },
): number | undefined {
	const value = parseNumber(raw);
	return value === undefined ? undefined : clamp(value, min, max);
}

export const getTrimStart = (element: ContentElement): number =>
	clampedNumber(element.layoutAttributes?.trimStart, { min: 0 }) ?? 0;

export const getTrimEnd = (element: ContentElement): number | undefined =>
	clampedNumber(element.layoutAttributes?.trimEnd, { min: 0 });
