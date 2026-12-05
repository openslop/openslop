// @vitest-environment happy-dom

import { describe, expect, it, vi } from "vitest";
import { seekAndPlay, type SeekablePlayer } from "../player-seek";

describe("seekAndPlay", () => {
	it("pauses the composition's playing audio when it seeks", async () => {
		vi.stubGlobal("requestAnimationFrame", () => 0);
		const container = document.createElement("div");
		const audio = container.appendChild(document.createElement("audio"));
		await audio.play();
		const player: SeekablePlayer = {
			pause: vi.fn(),
			seekTo: vi.fn(),
			play: vi.fn(),
			getContainerNode: () => container,
		};

		seekAndPlay(player, 120);

		expect(audio.paused).toBe(true);
	});
});
