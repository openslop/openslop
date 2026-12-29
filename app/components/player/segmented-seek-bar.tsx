"use client";

import { useMemo } from "react";
import { seekKeyStep } from "@/lib/components/slider-keys";
import { toFrames, toSeconds } from "@/lib/render/frames";
import { formatTime } from "@/lib/render/timestamps";
import { usePlayhead } from "./use-playhead";
import { SeekTooltip } from "./seek-tooltip";
import { ScrubBar } from "./scrub-bar";
import { usePlayerScrub } from "./use-player-scrub";
import { useLayout } from "./render-layout-context";

export function SegmentedSeekBar() {
	const { layout, segments } = useLayout();
	const { totalDurationSec } = layout;
	const frame = usePlayhead((at) => at);
	const progress =
		totalDurationSec > 0 ? toSeconds(frame, layout.fps) / totalDurationSec : 0;

	const scrub = usePlayerScrub();

	const breaks = useMemo(
		() => segments.slice(1).map(({ start }) => start / totalDurationSec),
		[segments, totalDurationSec],
	);

	return (
		<ScrubBar
			className="w-full"
			ariaLabel="Seek"
			ariaValueText={`${formatTime(toSeconds(frame, layout.fps))} of ${formatTime(totalDurationSec)}`}
			disabled={segments.length === 0}
			value={progress}
			breaks={breaks}
			onScrub={(ratio) =>
				scrub.seekTo(toFrames(ratio * totalDurationSec, layout.fps))
			}
			keyStep={seekKeyStep(totalDurationSec)}
			onScrubStart={scrub.start}
			onScrubEnd={scrub.end}
			renderTooltip={(hover) => <SeekTooltip hover={hover} />}
		/>
	);
}
