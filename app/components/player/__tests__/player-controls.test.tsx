import { describe, expect, it, vi } from "vitest";
import type { PlayerRef } from "@remotion/player";
import { renderToStaticMarkup } from "react-dom/server";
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

	it("names mute and fullscreen in a tooltip", () => {
		const html = render(true);

		expect(count(html, 'data-slot="tooltip-trigger"')).toBe(2);
		expect(html).toContain('aria-label="Mute"');
		expect(html).toContain('aria-label="Fullscreen"');
	});
});
