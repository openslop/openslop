import type { RenderLayout } from "@/lib/render/types";
import { toFrames } from "@/lib/render/frames";
import { allSequences } from "@/lib/render/sequences";

export function elementStartFrame(
	elementId: string,
	layout: Pick<RenderLayout, "series" | "sequences" | "fps">,
): number | null {
	const sequence = allSequences(layout).find((s) => s.element.id === elementId);
	return sequence ? toFrames(sequence.start, layout.fps) : null;
}
