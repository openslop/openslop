"use client";

import { toSeconds } from "@/lib/render/frames";
import { snapTargets } from "@/lib/render/snap";
import { useReadPlayhead } from "../use-playhead";
import type { TimelineRow } from "./timeline-rows";

export type SnapTargetsFor = (elementId: string) => number[];

export function useSnapTargets(
	rows: TimelineRow[],
	fps: number,
): SnapTargetsFor {
	const readPlayhead = useReadPlayhead();
	return (elementId) => [
		toSeconds(readPlayhead(), fps),
		...snapTargets(
			rows.flatMap((row) => row.clips),
			elementId,
		),
	];
}
