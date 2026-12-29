// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { element } from "@/lib/canvas/__tests__/_assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import type { ContentType } from "@/lib/canvas/types";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import {
	GenerationSettingsMenu,
	LayoutSettingsMenu,
} from "../element-settings";

const trigger = (title: string) => `button[aria-label="${title}"]`;

let canvas: ReturnType<typeof mountOnCanvas>;

const mount = (type: ContentType, attributes?: Record<string, string>) => {
	const mounted = element("el", type, "", attributes);
	canvas = mountOnCanvas([mounted]);
	canvas.render(
		<TooltipProvider>
			<GenerationSettingsMenu element={mounted} />
			<LayoutSettingsMenu element={mounted} />
		</TooltipProvider>,
	);
};

afterEach(() => canvas.unmount());

describe("settings menus", () => {
	it("sets an element's volume from its Playback settings", async () => {
		mount("speech", { volume: "5" });

		await click(trigger("Playback settings"));
		await act(async () =>
			document.body
				.querySelector('[role="slider"][aria-label="Volume"]')
				?.dispatchEvent(
					new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
				),
		);

		const [speech] = requireElement(canvas.editor, "el");
		expect(flatAttributes(speech).volume).toBe("6");
	});

	it("leaves out a menu with nothing in it", () => {
		mount("sound");

		expect(document.querySelector(trigger("Generation settings"))).toBeNull();
		expect(document.querySelector(trigger("Playback settings"))).not.toBeNull();
	});
});
