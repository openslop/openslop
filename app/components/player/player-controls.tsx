"use client";

import { Maximize, Volume2, VolumeX } from "@/components/ui/icon";
import { scrollToScene } from "@/app/components/canvas/utils/scroll-to";
import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { toSeconds } from "@/lib/render/frames";
import { gainToPosition, positionToGain } from "@/lib/render/gain-taper";
import { formatTime } from "@/lib/render/timestamps";
import { usePlayerControl } from "./player-control-context";
import {
	FRAME_EVENTS,
	usePlayerMuted,
	usePlayerValue,
	usePlayerVolume,
} from "./use-player-state";
import { useActiveSegmentIndex } from "./use-active-segment-index";
import { useLayout } from "./render-layout-context";
import { ScrubBar } from "./scrub-bar";

export function TimeDisplay() {
	const { layout } = useLayout();
	const seconds = usePlayerValue(
		FRAME_EVENTS,
		(player) => Math.floor(toSeconds(player.getCurrentFrame(), layout.fps)),
		0,
	);
	return (
		<span className="shrink-0 whitespace-nowrap font-numeric text-label text-muted-foreground">
			<span className="text-foreground">{formatTime(seconds)}</span> /{" "}
			{formatTime(layout.totalDurationSec)}
		</span>
	);
}

export function ScenePill() {
	const { segments } = useLayout();
	const activeIndex = useActiveSegmentIndex();
	const active = segments[activeIndex];
	if (!active) return null;
	return (
		<Button
			type="button"
			variant="secondary"
			size="readout"
			onClick={() => scrollToScene(active.sceneId)}
			aria-label={`Scroll to ${active.label}`}
			className="shrink-0"
		>
			{active.label}
		</Button>
	);
}

const VOLUME_KEY_STEP = 0.05;

export function VolumeControl() {
	const { player } = usePlayerControl();
	const volume = usePlayerVolume();
	const muted = usePlayerMuted();

	const toggleMute = () => {
		if (!player) return;
		if (player.isMuted()) player.unmute();
		else player.mute();
	};
	const onVolumeChange = (next: number) => {
		if (!player) return;
		player.setVolume(positionToGain(next));
		if (next > 0 && player.isMuted()) player.unmute();
	};

	return (
		<div className="flex items-center gap-1.5">
			<TooltipIconButton
				onClick={toggleMute}
				label={muted ? "Unmute" : "Mute"}
				unavailable={!player}
			>
				{muted || volume === 0 ? <VolumeX /> : <Volume2 />}
			</TooltipIconButton>
			<div className="hidden @md:block">
				<ScrubBar
					className="w-18"
					ariaLabel="Volume"
					value={muted ? 0 : gainToPosition(volume)}
					onScrub={onVolumeChange}
					keyStep={VOLUME_KEY_STEP}
					disabled={!player}
				/>
			</div>
		</div>
	);
}

export function FullscreenButton() {
	const { player } = usePlayerControl();
	const toggleFullscreen = () => {
		if (!player) return;
		if (player.isFullscreen()) player.exitFullscreen();
		else player.requestFullscreen();
	};
	return (
		<TooltipIconButton
			onClick={toggleFullscreen}
			label="Fullscreen"
			unavailable={!player}
		>
			<Maximize />
		</TooltipIconButton>
	);
}
