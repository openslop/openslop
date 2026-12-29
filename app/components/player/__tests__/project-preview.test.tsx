// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { click } from "@/app/components/canvas/__tests__/_mount";
import type { RenderLayout } from "@/lib/render/types";
import { ProjectPreview } from "../project-preview";

vi.mock("next/dynamic", () => ({
	default: () => () => null,
}));
vi.mock("@/app/components/toast-error-boundary", () => ({
	ToastErrorBoundary: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../active-scene-sync", () => ({ ActiveSceneSync: () => null }));
vi.mock("../playing-elements-sync", () => ({
	PlayingElementsSync: () => null,
}));
let player: PlayerRef | null = null;
vi.mock("../player-control-context", () => ({
	usePlayerControl: () => ({ player, registerPlayer: () => {} }),
}));

it("keeps the play surface in the keyboard tab order", () => {
	const markup = renderToStaticMarkup(
		<ProjectPreview layout={{} as RenderLayout} />,
	);
	const wrapper = document.createElement("div");
	wrapper.innerHTML = markup;
	const playButton = wrapper.querySelector<HTMLButtonElement>(
		'button[aria-label="Play or pause"]',
	);

	expect(playButton).not.toBeNull();
	expect(playButton?.hasAttribute("tabindex")).toBe(false);
	expect(playButton?.tabIndex).toBe(0);
});

it("plays and pauses the video on a click", async () => {
	let playing = false;
	player = {
		isPlaying: () => playing,
		isFullscreen: () => false,
		toggle: () => (playing = !playing),
		addEventListener: () => {},
		removeEventListener: () => {},
	} as unknown as PlayerRef;
	const root = createRoot(
		document.body.appendChild(document.createElement("div")),
	);
	act(() => root.render(<ProjectPreview layout={{} as RenderLayout} />));

	await click('button[aria-label="Play or pause"]');
	expect(playing).toBe(true);

	await click('button[aria-label="Play or pause"]');
	expect(playing).toBe(false);
	act(() => root.unmount());
});
