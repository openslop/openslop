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

const fakePlayer = (frame: number, muted = false) =>
	({
		getCurrentFrame: () => frame,
		seekTo: vi.fn(),
		isMuted: () => muted,
		mute: vi.fn(),
	}) as unknown as PlayerRef;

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

it("starts the first player where it is", async () => {
	const first = fakePlayer(0);
	await register(first);
	expect(first.seekTo).not.toHaveBeenCalled();
});

it("play from here with no player mounted shows the panel at that frame", async () => {
	await act(() => control.playFromFrame(7));
	expect(spies.showPlayer).toHaveBeenCalled();
	expect(spies.seekAndPlay).not.toHaveBeenCalled();

	const next = fakePlayer(0);
	await register(next);
	expect(next.seekTo).toHaveBeenCalledWith(7);
});

it("a player that mounts again picks up the frame the last one left", async () => {
	await register(fakePlayer(42));
	await register(null);

	const next = fakePlayer(0);
	await register(next);
	expect(next.seekTo).toHaveBeenCalledWith(42);
});

it("play from here with a mounted player plays at once", async () => {
	const player = fakePlayer(0);
	await register(player);
	await act(() => control.playFromFrame(7));
	expect(spies.seekAndPlay).toHaveBeenCalledWith(player, 7);
});

it.each([true, false])(
	"a player that mounts again is muted only if the last one was (%s)",
	async (muted) => {
		await register(fakePlayer(0, muted));
		await register(null);

		const next = fakePlayer(0);
		await register(next);
		expect(next.mute).toHaveBeenCalledTimes(muted ? 1 : 0);
	},
);
