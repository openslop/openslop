"use client";

import { useMemo, useRef } from "react";
import { usePlayerControl } from "./player-control-context";
import { silenceMediaIn } from "./silence-media";

export function usePlayerScrub() {
	const { player } = usePlayerControl();
	const wasPlaying = useRef(false);

	return useMemo(
		() => ({
			start() {
				if (!player) return;
				wasPlaying.current = player.isPlaying();
				if (!wasPlaying.current) return;
				player.pause();
				silenceMediaIn(player.getContainerNode());
			},
			seekTo(frame: number) {
				if (!player) return;
				player.seekTo(frame);
				if (wasPlaying.current) silenceMediaIn(player.getContainerNode());
			},
			end() {
				if (wasPlaying.current) player?.play();
				wasPlaying.current = false;
			},
		}),
		[player],
	);
}
