"use client";

import { useState } from "react";
import { HexAlphaColorPicker, HexColorInput } from "react-colorful";
import { NumberScrubber } from "@/components/ui/number-scrubber";
import {
	Popover,
	PopoverContent,
	PopoverHeader,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { alphaPercent, withAlphaPercent } from "@/lib/color/hex-alpha";
import { cn } from "@/lib/utils";
import "./color-field.css";

const CHECKERBOARD =
	"repeating-conic-gradient(currentColor 0% 25%, transparent 0% 50%) 50% / 8px 8px";

function Swatch({ color }: { color: string | null }) {
	return (
		<span
			className="block h-5 w-5 rounded-full border border-border text-muted-foreground"
			style={color ? { backgroundColor: color } : { background: CHECKERBOARD }}
		/>
	);
}

function SwatchButton({
	color,
	label,
	selected,
	onSelect,
}: {
	color: string | null;
	label: string;
	selected: boolean;
	onSelect: () => void;
}) {
	return (
		<SimpleTooltip label={label}>
			<button
				type="button"
				aria-label={label}
				aria-pressed={selected}
				onClick={onSelect}
				className={cn(
					"flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-surface-hover focus-ring",
					selected && "ring-2 ring-accent",
				)}
			>
				<Swatch color={color} />
			</button>
		</SimpleTooltip>
	);
}

/** For `pointerdown`: blurring any later races the picker's own change, or the popover's unmount. */
function commitTypedValue() {
	if (document.activeElement instanceof HTMLElement)
		document.activeElement.blur();
}

/**
 * Color picker in a popover: a saturation field with hue and opacity sliders,
 * hex entry, and the palette. A layer that can be switched off also gets a
 * "none" swatch.
 */
export function ColorField({
	value,
	onChange,
	swatches,
	label,
	empty,
}: {
	value: string | null;
	onChange: (value: string) => void;
	swatches: readonly string[];
	label: string;
	empty?: { label: string; onSelect: () => void };
}) {
	const [open, setOpen] = useState(false);
	const color = value ?? "#ffffff";

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<SimpleTooltip label={label}>
				<PopoverTrigger
					aria-label={`${label}: ${value ?? "None"}`}
					className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-media-toggle-hover-bg focus-ring"
				>
					<Swatch color={value} />
				</PopoverTrigger>
			</SimpleTooltip>
			<PopoverContent
				align="end"
				aria-label={label}
				className="w-60 p-3"
				onPointerDownOutside={commitTypedValue}
			>
				<PopoverHeader title={label} />

				<HexAlphaColorPicker
					color={color}
					onChange={onChange}
					onPointerDown={commitTypedValue}
				/>

				<div className="mt-3 flex items-center gap-2">
					<HexColorInput
						color={color}
						onChange={onChange}
						prefixed
						alpha
						aria-label={`${label} hex`}
						className="h-8 w-full min-w-0 rounded-md bg-input px-2 font-numeric text-label-xs text-foreground uppercase outline-none focus-ring"
					/>
					<NumberScrubber
						label={`${label} opacity`}
						value={alphaPercent(color)}
						min={0}
						max={100}
						step={1}
						suffix="%"
						onChange={(percent) => onChange(withAlphaPercent(color, percent))}
					/>
				</div>

				<div className="mt-3 grid grid-cols-7 gap-1.5 border-t border-border pt-3">
					{empty && (
						<SwatchButton
							color={null}
							label={empty.label}
							selected={value === null}
							onSelect={() => {
								empty.onSelect();
								setOpen(false);
							}}
						/>
					)}
					{swatches.map((swatch) => (
						<SwatchButton
							key={swatch}
							color={swatch}
							label={swatch}
							selected={value === swatch}
							onSelect={() => onChange(swatch)}
						/>
					))}
				</div>
			</PopoverContent>
		</Popover>
	);
}
