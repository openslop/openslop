"use client";

import { useRef } from "react";
import { usePlayerControl } from "./player-control-context";
import { resumeAfterSeek, silenceMedia } from "./player-seek";

export function usePlayerScrub() {
	const { player, seekTo } = usePlayerControl();
	const wasPlaying = useRef(false);

	return {
		start() {
			if (!player) return;
			wasPlaying.current = player.isPlaying();
			if (!wasPlaying.current) return;
			player.pause();
			silenceMedia(player);
		},
		seekTo(frame: number) {
			seekTo(frame);
			if (player && wasPlaying.current) silenceMedia(player);
		},
		end() {
			if (wasPlaying.current && player) resumeAfterSeek(player);
			wasPlaying.current = false;
		},
	};
}
