// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePlayerScrub } from "../use-player-scrub";

let player: PlayerRef;
vi.mock("../player-control-context", () => ({
	usePlayerControl: () => ({ player, seekTo: player.seekTo }),
}));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });
});

function renderScrub({ playing }: { playing: boolean }) {
	const calls: string[] = [];
	player = {
		isPlaying: () => playing,
		pause: () => calls.push("pause"),
		seekTo: (frame: number) => calls.push(`seekTo:${frame}`),
		play: () => calls.push("play"),
		getContainerNode: () => null,
	} as unknown as PlayerRef;
	let scrub: ReturnType<typeof usePlayerScrub> | undefined;
	function Probe() {
		scrub = usePlayerScrub();
		return null;
	}
	act(() => createRoot(document.createElement("div")).render(<Probe />));
	if (!scrub) throw new Error("usePlayerScrub did not render");
	return { scrub, calls };
}

describe("usePlayerScrub", () => {
	it("resumes a scrub that started while playing a frame after the seek", () => {
		const { scrub, calls } = renderScrub({ playing: true });

		scrub.start();
		scrub.seekTo(120);
		scrub.end();

		expect(calls).toEqual(["pause", "seekTo:120"]);

		vi.advanceTimersToNextFrame();

		expect(calls).toEqual(["pause", "seekTo:120", "play"]);
	});

	it("leaves a paused player paused", () => {
		const { scrub, calls } = renderScrub({ playing: false });

		scrub.start();
		scrub.seekTo(120);
		scrub.end();
		vi.advanceTimersToNextFrame();

		expect(calls).toEqual(["seekTo:120"]);
	});
});
