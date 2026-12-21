"use client";

import { useRef, useState } from "react";
import { Play, Pause } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { Waveform, type WaveformHandle } from "@/lib/components/waveform";
import { formatTime } from "@/lib/render/timestamps";

const TONES = {
	default: { button: "default", time: "text-muted-foreground" },
	/** In the side panel, in its heading's color. */
	panel: { button: "panel", time: "text-panel-label" },
} as const;

/** `row` puts the button next to the time in a wide strip. `stacked` fills a thumbnail. */
type Layout = "row" | "stacked";

/** `volume` is the playback gain, 0 to 1. */
export function AudioPlayer({
	src,
	volume,
	tone = "default",
	layout = "row",
}: {
	src: string;
	volume?: number;
	tone?: keyof typeof TONES;
	layout?: Layout;
}) {
	const waveformRef = useRef<WaveformHandle>(null);
	const [playing, setPlaying] = useState(false);
	const [currentTime, setCurrentTime] = useState(0);
	const [duration, setDuration] = useState(0);

	const playButton = (
		<TooltipIconButton
			label={playing ? "Pause" : "Play"}
			variant={TONES[tone].button}
			onClick={() => waveformRef.current?.toggle()}
			disabled={duration === 0}
			className="relative"
		>
			{playing ? <Pause /> : <Play />}
		</TooltipIconButton>
	);
	const waveform = (
		<Waveform
			ref={waveformRef}
			src={src}
			volume={volume}
			className={
				layout === "stacked"
					? "absolute inset-x-0 bottom-1 h-1/4"
					: "flex-1 basis-[160px] min-w-0 h-10"
			}
			onPlay={() => setPlaying(true)}
			onPause={() => setPlaying(false)}
			onTimeUpdate={(time, total) => {
				setCurrentTime(time);
				setDuration(total);
			}}
			onFinish={() => {
				setPlaying(false);
				setCurrentTime(0);
				waveformRef.current?.seek(0);
			}}
		/>
	);

	const time = (className: string) => (
		<span
			className={`text-badge font-numeric ${TONES[tone].time} ${className}`}
		>
			{formatTime(currentTime)}/{formatTime(duration)}
		</span>
	);

	if (layout === "stacked")
		return (
			<div className="relative flex size-full items-center justify-center">
				{time("absolute left-0 top-1 @max-[6rem]/tile:top-0.5")}
				{waveform}
				{playButton}
			</div>
		);
	return (
		<>
			{playButton}
			{waveform}
			{time("shrink-0 ml-auto")}
		</>
	);
}
