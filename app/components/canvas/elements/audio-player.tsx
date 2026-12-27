"use client";

import {
	useCallback,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from "react";
import { Play, Pause } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import {
	startPlayback,
	stopFailedPlayback,
} from "@/lib/components/start-playback";
import { Waveform } from "@/lib/components/waveform";
import { formatTime } from "@/lib/render/timestamps";
import { cn } from "@/lib/utils";
import { TileCorner } from "./tile-actions";

const TONES = {
	default: { button: "default", time: "text-muted-foreground" },
	/** In the side panel, in its heading's color. */
	panel: { button: "panel", time: "text-panel-label" },
} as const;

/** `row` puts the button next to the time in a wide strip. `stacked` fills a thumbnail, its time in the top-right corner unless `corner` takes it. */
type Layout = "row" | "stacked";

/** `volume` is the playback gain, 0 to 1. */
export function AudioPlayer({
	src,
	volume = 1,
	tone = "default",
	layout = "row",
	corner,
}: {
	src: string;
	volume?: number;
	tone?: keyof typeof TONES;
	layout?: Layout;
	corner?: ReactNode;
}) {
	const audioRef = useRef<HTMLAudioElement>(null);
	const [playing, setPlaying] = useState(false);
	const [currentTime, setCurrentTime] = useState(0);
	const [duration, setDuration] = useState(0);

	// The audio can load before React attaches its handlers.
	const attachAudio = useCallback((element: HTMLAudioElement | null) => {
		audioRef.current = element;
		setDuration(element?.duration || 0);
	}, []);

	// React has no `volume` attribute to set.
	useEffect(() => {
		if (audioRef.current) audioRef.current.volume = volume;
	}, [volume]);

	const togglePlayback = () => {
		const element = audioRef.current;
		if (!element) return;
		if (element.paused) startPlayback(element);
		else element.pause();
	};

	const seek = (time: number) => {
		if (audioRef.current) audioRef.current.currentTime = time;
		setCurrentTime(time);
	};

	const playButton = (
		<TooltipIconButton
			label={playing ? "Pause" : "Play"}
			variant={TONES[tone].button}
			onClick={togglePlayback}
			unavailable={duration === 0}
			className="relative"
		>
			{playing ? <Pause /> : <Play />}
		</TooltipIconButton>
	);
	const waveform = (
		<Waveform
			src={src}
			currentTime={currentTime}
			duration={duration}
			onSeek={seek}
			className={
				layout === "stacked"
					? "absolute inset-x-2 bottom-1 h-1/4"
					: "flex-1 basis-[160px] min-w-0 h-10"
			}
		/>
	);

	const time = (
		<span
			className={cn(
				"text-badge font-numeric",
				TONES[tone].time,
				layout === "row" && "shrink-0 ml-auto",
			)}
		>
			{formatTime(currentTime)}/{formatTime(duration)}
		</span>
	);

	const audio = (
		<audio
			ref={attachAudio}
			src={src}
			crossOrigin="anonymous"
			preload="metadata"
			hidden
			onDurationChange={(event) =>
				setDuration(event.currentTarget.duration || 0)
			}
			onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
			onPlay={() => setPlaying(true)}
			onPause={() => setPlaying(false)}
			onEnded={() => seek(0)}
			onError={(event) => stopFailedPlayback(event.currentTarget)}
		/>
	);

	if (layout === "stacked")
		return (
			<div className="relative flex size-full items-center justify-center">
				<TileCorner>{corner ?? time}</TileCorner>
				{waveform}
				{playButton}
				{audio}
			</div>
		);
	return (
		<>
			{playButton}
			{waveform}
			{time}
			{audio}
		</>
	);
}
