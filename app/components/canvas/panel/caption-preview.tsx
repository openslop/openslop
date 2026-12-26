"use client";

import { useState } from "react";
import { useElementWidth } from "@/lib/components/use-element-width";
import { ASPECT_RATIO_DIMENSIONS } from "@/lib/project/aspect-ratio";
import {
	captionFontSizePx,
	type CaptionStyle,
} from "@/lib/captions/caption-style";
import { useVideoSetting } from "@/lib/project/use-video-setting";
import { CaptionStage, sampleCaptions, useCaptionCycle } from "./caption-stage";

const MAX_HEIGHT = 168;

const SAMPLE = sampleCaptions("Style your captions exactly how you like them");

/** The caption at true scale in the project's frame; plays on hover like the presets. */
export function CaptionPreview({ style }: { style: CaptionStyle }) {
	const aspectRatio = useVideoSetting("aspectRatio");
	const { ref, width: available } = useElementWidth<HTMLDivElement>();
	const [playing, setPlaying] = useState(false);
	const { output } = ASPECT_RATIO_DIMENSIONS[aspectRatio];
	const scale = Math.min(available / output.width, MAX_HEIGHT / output.height);
	const height = Math.round(output.height * scale);
	const activeIndex = useCaptionCycle(SAMPLE.length, playing);

	return (
		<div
			ref={ref}
			onPointerEnter={() => setPlaying(true)}
			onPointerLeave={() => setPlaying(false)}
			className="flex justify-center"
		>
			<CaptionStage
				style={style}
				captions={SAMPLE}
				activeIndex={activeIndex}
				width={Math.round(output.width * scale)}
				height={height}
				fontSizePx={captionFontSizePx(style.fontSize, height)}
			/>
		</div>
	);
}
