import type { RenderLayout } from "@/lib/render/types";
import { toFrames } from "@/lib/render/frames";
import { clamp } from "@/lib/utils";

/**
 * The frame the player seeks to when an element's card is clicked (#1693): the
 * element's sequence start, clamped into the layout. An element with nothing
 * generated has no sequence, so the card's click does nothing extra.
 */
export function elementStartFrame(
	elementId: string,
	layout: RenderLayout,
): number | null {
	const sequence = layout.series.find((s) => s.element.id === elementId);
	if (!sequence) return null;
	return toFrames(
		clamp(sequence.start, 0, layout.totalDurationSec),
		layout.fps,
	);
}
