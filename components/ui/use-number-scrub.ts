"use client";

import {
	useRef,
	useState,
	type ComponentProps,
	type KeyboardEvent,
} from "react";
import { flushSync } from "react-dom";
import { usePointerDrag } from "@/lib/components/use-pointer-drag";
import { clamp } from "@/lib/utils";

/** Pointer travel, in px, that moves the value by one step. */
const PX_PER_STEP = 3;
const DRAG_THRESHOLD_PX = 3;

function quantize(
	value: number,
	min: number,
	max: number | undefined,
	step: number,
) {
	const decimals = (String(step).split(".")[1] ?? "").length;
	const snapped = Number((Math.round(value / step) * step).toFixed(decimals));
	return clamp(snapped, min, max ?? Infinity);
}

export type NumberScrubOptions = {
	value: number;
	min: number;
	/** Left out, the value has no ceiling. */
	max?: number;
	step: number;
	/** On every change, each step of a drag included. */
	onChange?: (value: number) => void;
	/** Once per change made: a drag on release, a key, a typed value or a reset. */
	onCommit?: (value: number) => void;
	resetValue?: number;
};

export function useNumberScrub({
	value,
	min,
	max,
	step,
	onChange,
	onCommit,
	resetValue,
}: NumberScrubOptions) {
	const [draft, setDraft] = useState<string | null>(null);
	const [dragged, setDragged] = useState<number | null>(null);
	const shown = dragged ?? value;
	const drag = useRef<{
		x: number;
		y: number;
		from: number;
		to: number;
		moved: boolean;
	}>(null);
	const scrub = useRef<HTMLDivElement>(null);

	const change = (next: number) => {
		if (next === value) return;
		onChange?.(next);
		onCommit?.(next);
	};
	const commit = (next: string) => {
		const parsed = Number.parseFloat(next);
		if (!Number.isNaN(parsed)) change(quantize(parsed, min, max, step));
		setDraft(null);
	};
	const closeToValue = () => {
		flushSync(() => setDraft(null));
		scrub.current?.focus();
	};
	const nudge = (steps: number) =>
		change(quantize(value + steps * step, min, max, step));

	const inputProps = {
		autoFocus: true,
		autoComplete: "off",
		inputMode: "decimal",
		value: draft ?? "",
		onFocus: (event) => event.currentTarget.select(),
		onChange: (event) => setDraft(event.target.value),
		onBlur: (event) => commit(event.target.value),
		onKeyDown: (event) => {
			if (event.key === "Enter") commit(event.currentTarget.value);
			if (event.key === "Enter" || event.key === "Escape") closeToValue();
		},
		onDoubleClick: () => {
			if (resetValue === undefined) return;
			change(resetValue);
			closeToValue();
		},
	} satisfies ComponentProps<"input">;

	const scrubProps = {
		ref: scrub,
		role: "spinbutton" as const,
		"aria-valuenow": shown,
		"aria-valuemin": min,
		"aria-valuemax": max,
		...usePointerDrag({
			onStart: (event) => {
				drag.current = {
					x: event.clientX,
					y: event.clientY,
					from: value,
					to: value,
					moved: false,
				};
			},
			onMove: (event) => {
				const start = drag.current;
				if (!start) return;
				const travel = event.clientX - start.x - (event.clientY - start.y);
				if (Math.abs(travel) < DRAG_THRESHOLD_PX && !start.moved) return;
				start.moved = true;
				const next = quantize(
					start.from + (travel / PX_PER_STEP) * step,
					min,
					max,
					step,
				);
				if (next === start.to) return;
				start.to = next;
				setDragged(next);
				onChange?.(next);
			},
			onEnd: () => {
				const start = drag.current;
				if (start && !start.moved) setDraft(String(value));
				if (start && start.to !== start.from) onCommit?.(start.to);
				drag.current = null;
				setDragged(null);
			},
		}),
		onKeyDown: (event: KeyboardEvent) => {
			if (event.key === "ArrowUp" || event.key === "ArrowRight") nudge(1);
			else if (event.key === "ArrowDown" || event.key === "ArrowLeft")
				nudge(-1);
			else if (event.key === "Enter") setDraft(String(value));
			else return;
			event.preventDefault();
		},
	};

	return { value: shown, editing: draft !== null, inputProps, scrubProps };
}
