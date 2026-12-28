"use client";

import type { PlayerRef } from "@remotion/player";
import { useCallback, useSyncExternalStore } from "react";
import { usePlayerControl } from "./player-control-context";

type PlayerEvent = "play" | "pause" | "volumechange" | "mutechange";

const PLAY_EVENTS: readonly PlayerEvent[] = ["play", "pause"];
const VOLUME_EVENTS: readonly PlayerEvent[] = ["volumechange"];
const MUTE_EVENTS: readonly PlayerEvent[] = ["mutechange"];

function usePlayerValue<T>(
	events: readonly PlayerEvent[],
	read: (player: PlayerRef) => T,
	fallback: T,
): T {
	const { player } = usePlayerControl();
	const subscribe = useCallback(
		(notify: () => void) => {
			if (!player) return () => {};
			for (const event of events) player.addEventListener(event, notify);
			return () => {
				for (const event of events) player.removeEventListener(event, notify);
			};
		},
		[player, events],
	);
	return useSyncExternalStore(
		subscribe,
		() => (player ? read(player) : fallback),
		() => fallback,
	);
}

export function usePlayerPlaying() {
	return usePlayerValue(PLAY_EVENTS, (player) => player.isPlaying(), false);
}

export function usePlayerVolume() {
	return usePlayerValue(VOLUME_EVENTS, (player) => player.getVolume(), 1);
}

export function usePlayerMuted() {
	return usePlayerValue(MUTE_EVENTS, (player) => player.isMuted(), false);
}
