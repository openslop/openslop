"use client";

import { useState } from "react";
import isEqual from "lodash/isEqual";
import uniq from "lodash/uniq";
import {
	CAPTION_PRESETS,
	CAPTION_THUMBNAIL_SAMPLE,
	type CaptionPreset,
} from "@/lib/captions/caption-presets";
import type { CaptionStyle } from "@/lib/captions/caption-style";
import { cn } from "@/lib/utils";
import { CaptionFontLibrary } from "../caption-fonts";
import { CaptionStage, useCaptionCycle } from "./caption-stage";

const WIDTH = 96;
const HEIGHT = 54;
// Thumbnails preview the look, not the framing, so they use a legible fixed
// size rather than the preset's percentage of the frame height.
const FONT_PX = 11;

const PRESET_FONTS = uniq(CAPTION_PRESETS.map(({ style }) => style.font));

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
	const activeIndex = useCaptionCycle(CAPTION_THUMBNAIL_SAMPLE.length, active);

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
				captions={CAPTION_THUMBNAIL_SAMPLE}
				activeIndex={activeIndex}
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
			<CaptionFontLibrary fonts={PRESET_FONTS} />
			{CAPTION_PRESETS.map((preset) => (
				<PresetCard
					key={preset.key}
					preset={preset}
					selected={isEqual(style, preset.style)}
					onSelect={() => onSelect(preset.style)}
				/>
			))}
		</div>
	);
}
