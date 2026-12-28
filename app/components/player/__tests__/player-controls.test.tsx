// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FullscreenButton, VolumeControl } from "../player-controls";

let player: PlayerRef | null = null;

vi.mock("../player-control-context", () => ({
	usePlayerControl: () => ({ player }),
}));

const render = (mounted: boolean) => {
	player = mounted ? ({} as PlayerRef) : null;
	return renderToStaticMarkup(
		<TooltipProvider>
			<VolumeControl />
			<FullscreenButton />
		</TooltipProvider>,
	);
};

const count = (html: string, attribute: string) =>
	html.split(attribute).length - 1;

describe("player controls without a mounted player", () => {
	it("marks mute, volume and fullscreen unavailable, keeping their tooltips reachable", () => {
		const html = render(false);

		expect(html).not.toContain(' disabled=""');
		expect(count(html, 'aria-disabled="true"')).toBe(3);
	});

	it("enables all three once a player mounts", () => {
		const html = render(true);

		expect(html).not.toContain(' disabled=""');
		expect(html).not.toContain("aria-disabled");
	});
});

describe("VolumeControl", () => {
	let sound: { gain: number; muted: boolean };
	let root: Root;

	beforeEach(() => {
		sound = { gain: 1, muted: false };
		const events = new EventTarget();
		const change = (next: Partial<typeof sound>, event: string) => {
			Object.assign(sound, next);
			events.dispatchEvent(new Event(event));
		};
		player = {
			addEventListener: events.addEventListener.bind(events),
			removeEventListener: events.removeEventListener.bind(events),
			getVolume: () => sound.gain,
			setVolume: (gain: number) => change({ gain }, "volumechange"),
			isMuted: () => sound.muted,
			mute: () => change({ muted: true }, "mutechange"),
			unmute: () => change({ muted: false }, "mutechange"),
		} as unknown as PlayerRef;
		root = createRoot(document.body.appendChild(document.createElement("div")));
		act(() =>
			root.render(
				<TooltipProvider>
					<VolumeControl />
				</TooltipProvider>,
			),
		);
	});

	afterEach(() => act(() => root.unmount()));

	const slider = () => {
		const found = document.querySelector('[aria-label="Volume"]');
		if (!found) throw new Error("no volume slider");
		return found;
	};

	it("mutes the video, then brings its sound back", async () => {
		await click('button[aria-label="Mute"]');
		expect(sound.muted).toBe(true);

		await click('button[aria-label="Unmute"]');
		expect(sound.muted).toBe(false);
	});

	it("moves the volume to where the slider is set", () => {
		act(() => {
			slider().dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
			);
		});

		expect(sound.gain).toBeLessThan(1);
		expect(slider().getAttribute("aria-valuenow")).toBe("95");
	});
});
