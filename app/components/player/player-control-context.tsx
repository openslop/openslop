"use client";

import type { CallbackListener, PlayerRef } from "@remotion/player";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createStore, type StoreApi } from "zustand/vanilla";
import { createRequiredContext } from "@/lib/components/create-required-context";
import { usePlayerPlacement } from "./player-placement-context";
import { seekAndPlay } from "./player-seek";

type PlayerControl = {
	player: PlayerRef | null;
	playhead: StoreApi<number>;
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
	const [playhead] = useState(() => createStore(() => 0));
	const { showPlayer } = usePlayerPlacement();

	useEffect(() => {
		if (!player) return;
		const follow: CallbackListener<"frameupdate"> = ({ detail }) =>
			playhead.setState(detail.frame);
		player.seekTo(playhead.getState());
		player.addEventListener("frameupdate", follow);
		return () => player.removeEventListener("frameupdate", follow);
	}, [player, playhead]);

	const value = useMemo<PlayerControl>(() => {
		const seekTo = (frame: number) => {
			playhead.setState(frame);
			player?.seekTo(frame);
		};
		return {
			player,
			playhead,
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
	}, [player, playhead, showPlayer]);

	return <PlayerControlContext value={value}>{children}</PlayerControlContext>;
}
