"use client";

import { useRef } from "react";
import { usePlayerControl } from "./player-control-context";
import { silenceMediaIn } from "./silence-media";

export function usePlayerScrub() {
	const { player } = usePlayerControl();
	const wasPlaying = useRef(false);

	const scrub = {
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
			if (wasPlaying.current && player)
				requestAnimationFrame(() => player.play());
			wasPlaying.current = false;
		},
		jumpTo(frame: number) {
			scrub.start();
			scrub.seekTo(frame);
			scrub.end();
		},
	};
	return scrub;
}
