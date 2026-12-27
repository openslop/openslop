"use client";

import type { PlayerRef } from "@remotion/player";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";
import { usePlayerPlacement } from "./player-placement-context";
import { seekAndPlay } from "./player-seek";

type PlayerControl = {
	player: PlayerRef | null;
	registerPlayer: (player: PlayerRef | null) => void;
	seekTo: (frame: number) => void;
	jumpTo: (frame: number) => void;
	playFromFrame: (frame: number) => void;
};

const [PlayerControlContext, usePlayerControl] =
	createRequiredContext<PlayerControl>("PlayerControlContext");
export { usePlayerControl };

export function PlayerControlProvider({ children }: { children: ReactNode }) {
	const [player, registerPlayer] = useState<PlayerRef | null>(null);
	const { showPlayer } = usePlayerPlacement();
	// The preview remounts whenever the panel moves, hides or waits on the queue.
	const openAtFrameRef = useRef<number | null>(null);

	useEffect(() => {
		if (!player) return;
		const openAt = openAtFrameRef.current;
		if (openAt !== null) player.seekTo(openAt);
		return () => {
			openAtFrameRef.current = player.getCurrentFrame();
		};
	}, [player]);

	const value = useMemo<PlayerControl>(() => {
		const seekTo = (frame: number) => {
			if (player) player.seekTo(frame);
			else openAtFrameRef.current = frame;
		};
		return {
			player,
			registerPlayer,
			seekTo,
			jumpTo: (frame) => {
				if (player?.isPlaying()) seekAndPlay(player, frame);
				else seekTo(frame);
			},
			playFromFrame: (frame) => {
				if (player) seekAndPlay(player, frame);
				else seekTo(frame);
				showPlayer();
			},
		};
	}, [player, showPlayer]);

	return <PlayerControlContext value={value}>{children}</PlayerControlContext>;
}
