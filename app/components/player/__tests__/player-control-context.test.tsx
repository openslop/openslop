// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	PlayerControlProvider,
	usePlayerControl,
} from "../player-control-context";

const spies = vi.hoisted(() => ({
	showPlayer: vi.fn(),
	seekAndPlay: vi.fn(),
}));
vi.mock("../player-placement-context", () => ({
	usePlayerPlacement: () => ({ showPlayer: spies.showPlayer }),
}));
vi.mock("../player-seek", () => ({
	seekAndPlay: spies.seekAndPlay,
}));

const fakePlayer = ({ playing = false } = {}) => {
	const events = new EventTarget();
	const player = {
		addEventListener: events.addEventListener.bind(events),
		removeEventListener: events.removeEventListener.bind(events),
		isPlaying: () => playing,
		seekTo: vi.fn(),
	} as unknown as PlayerRef;
	const playTo = (frame: number) =>
		events.dispatchEvent(new CustomEvent("frameupdate", { detail: { frame } }));
	return { player, playTo };
};

let control: ReturnType<typeof usePlayerControl>;
function Reader({ onRead }: { onRead: (value: typeof control) => void }) {
	onRead(usePlayerControl());
	return null;
}

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(async () => {
	root = createRoot(container);
	await act(async () =>
		root.render(
			<PlayerControlProvider>
				<Reader onRead={(value) => (control = value)} />
			</PlayerControlProvider>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

const register = (player: PlayerRef | null) =>
	act(() => control.registerPlayer(player));

it("play from here with no player mounted shows the panel at that frame", async () => {
	await act(() => control.playFromFrame(7));
	expect(spies.showPlayer).toHaveBeenCalled();
	expect(spies.seekAndPlay).not.toHaveBeenCalled();

	const { player } = fakePlayer();
	await register(player);
	expect(player.seekTo).toHaveBeenCalledWith(7);
});

it("the playhead stays where a player left it, and the next one opens there", async () => {
	const first = fakePlayer();
	await register(first.player);
	first.playTo(42);
	await register(null);

	const { player } = fakePlayer();
	await register(player);
	expect(player.seekTo).toHaveBeenCalledWith(42);
});

it("play from here with a mounted player plays at once", async () => {
	const { player } = fakePlayer();
	await register(player);
	await act(() => control.playFromFrame(7));
	expect(spies.seekAndPlay).toHaveBeenCalledWith(player, 7);
});

it("the last seek before a player mounts is where it opens, still paused", async () => {
	await act(() => control.jumpTo(7));
	await act(() => control.seekTo(12));

	const { player } = fakePlayer();
	await register(player);
	expect(player.seekTo).toHaveBeenCalledExactlyOnceWith(12);
	expect(spies.seekAndPlay).not.toHaveBeenCalled();
});

it("a jump only seeks a paused player", async () => {
	const { player } = fakePlayer();
	await register(player);
	await act(() => control.jumpTo(7));
	expect(player.seekTo).toHaveBeenLastCalledWith(7);
	expect(spies.seekAndPlay).not.toHaveBeenCalled();
});

it("a jump keeps a playing player playing", async () => {
	const { player } = fakePlayer({ playing: true });
	await register(player);
	await act(() => control.jumpTo(7));
	expect(spies.seekAndPlay).toHaveBeenCalledExactlyOnceWith(player, 7);
});
