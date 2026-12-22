"use client";

import { useRef } from "react";
import { usePlayerControl } from "./player-control-context";
import { resumeAfterSeek, seekAndPlay, silenceMedia } from "./player-seek";

export function usePlayerScrub() {
	const { player } = usePlayerControl();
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
			if (!player) return;
			player.seekTo(frame);
			if (wasPlaying.current) silenceMedia(player);
		},
		end() {
			if (wasPlaying.current && player) resumeAfterSeek(player);
			wasPlaying.current = false;
		},
		jumpTo(frame: number) {
			if (!player) return;
			if (player.isPlaying()) seekAndPlay(player, frame);
			else player.seekTo(frame);
		},
	};
}
