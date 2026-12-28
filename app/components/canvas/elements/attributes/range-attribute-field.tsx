"use client";

import { useState } from "react";
import { SliderField } from "@/components/ui/slider";
import { parseNumber } from "@/lib/canvas/element-attributes";

/** A slider whose readout follows the drag; the value is written once, on release or per arrow key. */
export function RangeAttributeField({
	value,
	onCommit,
	label,
	format,
	min,
	max,
	fallback,
}: {
	value: string;
	onCommit: (value: string) => void;
	label: string;
	format: (value: string) => string;
	min: number;
	max: number;
	/** Where the thumb rests while the element has no value. */
	fallback?: string;
}) {
	const [dragged, setDragged] = useState<number>();
	// Any new value, the drag's own commit or an undo, ends the drag so the thumb follows it.
	const [lastValue, setLastValue] = useState(value);
	if (lastValue !== value) {
		setLastValue(value);
		setDragged(undefined);
	}
	const position =
		dragged ?? parseNumber(value) ?? parseNumber(fallback) ?? min;

	const commit = ([next]: number[]) => {
		if (String(next) !== value) onCommit(String(next));
	};

	return (
		<SliderField
			min={min}
			max={max}
			value={[position]}
			onValueChange={([next]) => setDragged(next)}
			onValueCommit={commit}
			aria-label={label}
			readout={format(dragged === undefined ? value : String(dragged))}
			widest={format(String(max))}
		/>
	);
}
