"use client";

import { useState } from "react";
import isEqual from "lodash/isEqual";
import {
	CAPTION_PRESETS,
	type CaptionPreset,
} from "@/lib/captions/caption-presets";
import type { CaptionStyle } from "@/lib/captions/caption-style";
import { cn } from "@/lib/utils";
import { CaptionStage } from "./caption-stage";

const WIDTH = 96;
const HEIGHT = 54;
// Thumbnails preview the look, so they use a legible fixed size, not the preset's share of the frame.
const FONT_PX = 11;

function PresetCard({
	preset,
	selected,
	onSelect,
}: {
	preset: CaptionPreset;
	selected: boolean;
	onSelect: () => void;
}) {
	const [active, setActive] = useState(false);

	return (
		<button
			type="button"
			onClick={onSelect}
			onPointerEnter={() => setActive(true)}
			onPointerLeave={() => setActive(false)}
			onFocus={() => setActive(true)}
			onBlur={() => setActive(false)}
			aria-pressed={selected}
			className={cn(
				"flex flex-col items-center gap-1 rounded-lg p-1 transition-colors focus-ring",
				selected ? "bg-secondary" : "hover:bg-secondary/60",
			)}
		>
			<CaptionStage
				style={preset.style}
				sentence="Look at this"
				playing={active}
				width={WIDTH}
				height={HEIGHT}
				fontSizePx={FONT_PX}
				lineMs={Infinity}
			/>
			<span className="text-label-xs text-panel-label">{preset.label}</span>
		</button>
	);
}

export function CaptionPresetGrid({
	style,
	onSelect,
}: {
	style: CaptionStyle;
	onSelect: (style: CaptionStyle) => void;
}) {
	return (
		<div className="grid grid-cols-2 gap-1">
			{Object.entries(CAPTION_PRESETS).map(([key, preset]) => (
				<PresetCard
					key={key}
					preset={preset}
					selected={isEqual(style, preset.style)}
					onSelect={() => onSelect(preset.style)}
				/>
			))}
		</div>
	);
}
