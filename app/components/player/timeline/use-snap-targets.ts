"use client";

import { toSeconds } from "@/lib/render/frames";
import { snapTargets } from "@/lib/render/snap";
import { usePlayerControl } from "../player-control-context";
import type { TimelineRow } from "./timeline-rows";

export type SnapTargetsFor = (elementId: string) => number[];

export function useSnapTargets(
	rows: TimelineRow[],
	fps: number,
): SnapTargetsFor {
	const { player } = usePlayerControl();
	return (elementId) => [
		...(player ? [toSeconds(player.getCurrentFrame(), fps)] : []),
		...snapTargets(
			rows.flatMap((row) => row.clips),
			elementId,
		),
	];
}
