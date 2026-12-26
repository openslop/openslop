// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { element } from "@/lib/canvas/__tests__/_assets";
import type { ContentType } from "@/lib/canvas/types";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import {
	GenerationSettingsMenu,
	LayoutSettingsMenu,
} from "../element-settings";

const trigger = (title: string) => `button[aria-label="${title}"]`;

let canvas: ReturnType<typeof mountOnCanvas>;

const mount = (type: ContentType) => {
	const mounted = element("el", type);
	canvas = mountOnCanvas([mounted]);
	canvas.render(
		<TooltipProvider>
			<GenerationSettingsMenu element={mounted} />
			<LayoutSettingsMenu element={mounted} />
		</TooltipProvider>,
	);
};

const listedLabels = () =>
	Array.from(
		document.body.querySelectorAll(
			'[data-slot="popover-content"] .grid > span',
		),
		({ textContent }) => textContent,
	);

afterEach(() => canvas.unmount());

describe("settings menus", () => {
	it.each([
		{ title: "Generation settings", labels: ["Emotion", "Speed"] },
		{
			title: "Playback settings",
			labels: ["Volume", "Trim start", "Trim end"],
		},
	])(
		"lists only its own attributes under $title",
		async ({ title, labels }) => {
			mount("speech");

			await click(trigger(title));

			expect(listedLabels()).toEqual(labels);
		},
	);

	it("leaves out a menu with nothing in it", () => {
		mount("sound");

		expect(document.querySelector(trigger("Generation settings"))).toBeNull();
		expect(document.querySelector(trigger("Playback settings"))).not.toBeNull();
	});
});
