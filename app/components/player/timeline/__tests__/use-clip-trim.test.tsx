// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { findElementById } from "@/lib/canvas/editor-ops";
import { getTrimEnd, getTrimStart } from "@/lib/canvas/element-attributes";
import { isContentElement } from "@/lib/canvas/guards";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import type { TimelineClip } from "../timeline-rows";
import { useClipTrim } from "../use-clip-trim";

const PX_PER_SEC = 10;

const video = resolvedElement({
	id: "video",
	type: "video",
	trimDurationSec: 10,
	mediaDurationSec: 10,
});

const clip: TimelineClip = {
	key: "video-0",
	element: video,
	start: 0,
	duration: 10,
	minDuration: 0,
};

const NEARBY_SEC = 9.5;
const snap = { targets: () => [NEARBY_SEC], onSnap: () => {} };

function Handles() {
	const { handleProps } = useClipTrim(clip, PX_PER_SEC, snap);
	return (
		<>
			<div data-testid="start" {...handleProps.start} />
			<div data-testid="end" {...handleProps.end} />
		</>
	);
}

let canvas: ReturnType<typeof mountOnCanvas>;
beforeEach(() => {
	canvas = mountOnCanvas([scene([content("video")])]);
	canvas.render(<Handles />);
});
afterEach(() => canvas.unmount());

const stored = () => {
	const [element] = findElementById(canvas.editor, "video") ?? [];
	if (!isContentElement(element)) throw new Error("the video left the canvas");
	return element;
};

function dragHandle(edge: "start" | "end", fromX: number, toX: number) {
	const handle = document.querySelector(`[data-testid="${edge}"]`);
	if (!handle) throw new Error(`no ${edge} handle`);
	const pointer = (type: string, clientX: number) =>
		act(() => {
			handle.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					button: 0,
					pointerId: 1,
					clientX,
				}),
			);
		});
	pointer("pointerdown", fromX);
	pointer("pointermove", toX);
	pointer("pointerup", toX);
}

it("stores the dragged end as the element's out-point, leaving its in-point", () => {
	dragHandle("end", 100, 70);

	expect(getTrimEnd(stored())).toBe(7);
	expect(getTrimStart(stored())).toBe(0);
});

it("stores the dragged start as the element's in-point, leaving its out-point", () => {
	dragHandle("start", 0, 30);

	expect(getTrimStart(stored())).toBe(3);
	expect(getTrimEnd(stored())).toBeUndefined();
});

it("stores nothing for a press that never moves the edge", () => {
	dragHandle("end", 100, 100);

	expect(getTrimEnd(stored())).toBeUndefined();
});

it("snaps a dragged edge to a target within reach", () => {
	dragHandle("end", 100, 98);

	expect(getTrimEnd(stored())).toBe(NEARBY_SEC);
});
