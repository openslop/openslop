import type { Dimensions } from "@/lib/project/aspect-ratio";

const GIF_MAX_SIDE = 960;
const SIZE_STEP = 16;

/** GPT Image 2.6 takes GIF frames at most 960px a side, in steps of 16. */
export function gifSize({ width, height }: Dimensions): Dimensions {
	const scale = Math.min(1, GIF_MAX_SIDE / Math.max(width, height));
	const fit = (side: number) =>
		Math.floor((side * scale) / SIZE_STEP) * SIZE_STEP;
	return { width: fit(width), height: fit(height) };
}
