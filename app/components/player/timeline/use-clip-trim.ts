"use client";

import { useRef, useState } from "react";
import isMatch from "lodash/isMatch";
import pick from "lodash/pick";
import { useSlateStatic } from "slate-react";
import { resetTrim, setTrimPoint } from "@/lib/canvas/editor-ops";
import { usePointerDrag } from "@/lib/components/use-pointer-drag";
import {
	playedTrim,
	trimmableEdges,
	trimPointSec,
	type TrimEdge,
} from "@/lib/render/clip-trim";
import { extensionDuration } from "@/lib/render/sequences";
import { snapTrimEdge, type SnappedTrim } from "@/lib/render/snap";
import type { TimelineClip } from "./timeline-rows";

const SNAP_PX = 8;

export type SnapTargetsFor = (elementId: string) => number[];

function useEdgeDrag(
	pxPerSec: number,
	onTrim: (deltaSec: number, snapping: boolean) => void,
	onEnd: () => void,
) {
	const originX = useRef(0);
	return usePointerDrag({
		onStart: (event) => {
			event.preventDefault();
			originX.current = event.clientX;
		},
		onMove: (event) =>
			onTrim((event.clientX - originX.current) / pxPerSec, !event.altKey),
		onEnd,
	});
}

/** A drag previews the moved edge and stores only that edge on release: one layout rebuild, one undo step. Alt holds the handle free of the snap targets. */
export function useClipTrim(
	clip: TimelineClip,
	pxPerSec: number,
	snapTargetsFor: SnapTargetsFor,
) {
	const { element } = clip;
	const played = playedTrim(clip);
	const editor = useSlateStatic();
	const [preview, setPreview] = useState<SnappedTrim | null>(null);

	const trimBy = (edge: TrimEdge) => (deltaSec: number, snapping: boolean) => {
		setPreview(
			snapTrimEdge(
				clip,
				edge,
				deltaSec,
				snapping && deltaSec !== 0 ? snapTargetsFor(element.id) : [],
				SNAP_PX / pxPerSec,
			),
		);
	};

	const commit = (edge: TrimEdge) => () => {
		setPreview(null);
		if (!preview || isMatch(played, preview.trim)) return;
		setTrimPoint(editor, element.id, edge, trimPointSec(preview.trim, edge));
	};

	const handles = {
		start: {
			...useEdgeDrag(pxPerSec, trimBy("start"), commit("start")),
			onDoubleClick: () => resetTrim(editor, element.id, "start"),
		},
		end: {
			...useEdgeDrag(pxPerSec, trimBy("end"), commit("end")),
			onDoubleClick: () => resetTrim(editor, element.id, "end"),
		},
	};

	const trim = preview?.trim ?? played;

	return {
		trim,
		trimming: preview !== null,
		snappedSec: preview?.snappedSec ?? null,
		extensionSec: extensionDuration(clip, trim.trimDurationSec),
		handleProps: pick(handles, trimmableEdges(element)),
	};
}
