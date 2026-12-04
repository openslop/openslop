"use client";

import { Pause, Play } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { startPlayback } from "./start-playback";
import { useMediaValue } from "./use-media-value";

const PLAYBACK_EVENTS = ["play", "pause"] as const;

export function VideoControls({ video }: { video: HTMLVideoElement }) {
	const playing = useMediaValue(
		video,
		PLAYBACK_EVENTS,
		(media) => !media.paused,
		false,
	);
	return (
		<div className="pointer-events-none absolute inset-0 flex items-center justify-center">
			<TooltipIconButton
				label={playing ? "Pause" : "Play"}
				variant="onMedia"
				shape="round"
				onClick={() => (playing ? video.pause() : startPlayback(video))}
				className="pointer-events-auto"
			>
				{playing ? <Pause /> : <Play />}
			</TooltipIconButton>
		</div>
	);
}
