"use client";

import type { EventTypes } from "@remotion/player";
import { useMediaValue } from "@/lib/components/use-media-value";
import { usePlayerControl } from "./player-control-context";

const PLAY_EVENTS: readonly EventTypes[] = ["play", "pause"];
const VOLUME_EVENTS: readonly EventTypes[] = ["volumechange"];
const MUTE_EVENTS: readonly EventTypes[] = ["mutechange"];
const FULLSCREEN_EVENTS: readonly EventTypes[] = ["fullscreenchange"];

export function usePlayerPlaying() {
	const { player } = usePlayerControl();
	return useMediaValue(player, PLAY_EVENTS, (p) => p.isPlaying(), false);
}

export function usePlayerVolume() {
	const { player } = usePlayerControl();
	return useMediaValue(player, VOLUME_EVENTS, (p) => p.getVolume(), 1);
}

export function usePlayerMuted() {
	const { player } = usePlayerControl();
	return useMediaValue(player, MUTE_EVENTS, (p) => p.isMuted(), false);
}

export function usePlayerFullscreen() {
	const { player } = usePlayerControl();
	return useMediaValue(
		player,
		FULLSCREEN_EVENTS,
		(p) => p.isFullscreen(),
		false,
	);
}
