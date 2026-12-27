import type { ElementRole, LayerType } from "@/lib/canvas/types";
import {
	layoutCaptions,
	type CaptionSequence,
} from "@/lib/render/caption-sequences";
import { allSequences, totalDuration } from "@/lib/render/sequences";
import type { Sequence, RenderLayout } from "@/lib/render/types";
import { keysOf } from "@/lib/utils";

export type TimelineClip = Sequence & { key: string };

export type TimelineRow = {
	key: string;
	id: ElementRole;
	label: string;
	kind: LayerType;
	clips: TimelineClip[];
};

/** In stacking order, top row first. */
const ROW_LABELS: Record<ElementRole, string> = {
	foreground: "Visuals",
	overlay: "Speech",
	effect: "Effects",
	background: "Music",
};

// Clips accumulated on the frame grid land a few ULPs apart, so a hair of
// overlap still counts as a touch.
const TOUCH_EPSILON = 1e-6;

function sequencesForRole(layout: RenderLayout, role: ElementRole): Sequence[] {
	return allSequences(layout)
		.filter((sequence) => sequence.element.role === role)
		.sort((a, b) => a.start - b.start);
}

/**
 * Splits clips into as few lanes as they can occupy without overlapping, the
 * way a linear editor stacks simultaneous sounds. Expects clips in start order.
 *
 * `toleranceSec` is the overlap that doesn't count as one: audio either side of
 * a scene boundary runs into its neighbour by the cross-fade without ever
 * really playing over it.
 */
export function packLanes<
	T extends Pick<Sequence, "start" | "duration" | "minDuration">,
>(clips: T[], toleranceSec = 0): T[][] {
	const lanes: T[][] = [];
	for (const clip of clips) {
		const lane = lanes.find((candidate) => {
			const last = candidate[candidate.length - 1];
			return (
				last.start + totalDuration(last) - toleranceSec - TOUCH_EPSILON <=
				clip.start
			);
		});
		if (lane) lane.push(clip);
		else lanes.push([clip]);
	}
	return lanes;
}

/** Numbers each element's clips in turn, so a clip that moves keeps its key and its loaded media. */
function withKeys<T extends Pick<Sequence, "element">>(
	clips: T[],
	prefix: string,
) {
	const counts = new Map<string, number>();
	return clips.map((clip) => {
		const { id } = clip.element;
		const index = counts.get(id) ?? 0;
		counts.set(id, index + 1);
		return { ...clip, key: `${prefix}-${id}-${index}` };
	});
}

/** Roles with nothing to show are dropped. */
export function buildTimelineRows(layout: RenderLayout): TimelineRow[] {
	return keysOf(ROW_LABELS).flatMap((role) => {
		const lanes = packLanes(
			withKeys(sequencesForRole(layout, role), role),
			layout.transitionDurationSec,
		);
		return lanes.map((lane, index) => ({
			key: `${role}-${index}`,
			id: role,
			label: ROW_LABELS[role],
			kind: lane[0].element.layer,
			clips: lane,
		}));
	});
}

export type CaptionClip = CaptionSequence & { key: string };

export type CaptionRow = {
	key: string;
	label: string;
	kind: "captions";
	clips: CaptionClip[];
};

export function buildCaptionRows(layout: RenderLayout): CaptionRow[] {
	const clips = withKeys(layoutCaptions(layout), "caption");
	return packLanes(clips).map((lane, index) => ({
		key: `captions-${index}`,
		label: "Captions",
		kind: "captions",
		clips: lane,
	}));
}
