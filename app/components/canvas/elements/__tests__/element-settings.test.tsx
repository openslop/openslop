// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { element } from "@/lib/canvas/__tests__/_assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import type { ContentType } from "@/lib/canvas/types";
import {
	click,
	mountOnCanvas,
	type,
} from "@/app/components/canvas/__tests__/_mount";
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

	it("keeps a trim typed just before the menu's own button closes it", async () => {
		mount("video");
		await click(trigger("Playback settings"));
		const button = document.querySelector<HTMLElement>(
			trigger("Playback settings"),
		);
		const field = document.querySelector<HTMLInputElement>(
			'input[aria-label="Trim end in seconds"]',
		);
		if (!button || !field) throw new Error("no trim to type");
		field.focus();
		await type(field, "2.5");

		await act(async () => {
			const takesFocus = button.dispatchEvent(
				new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
			);
			if (takesFocus) button.focus();
			button.click();
		});

		const [video] = requireElement(canvas.editor, "el");
		expect(flatAttributes(video).trimEnd).toBe("2.5");
	});

	it("leaves out a menu with nothing in it", () => {
		mount("sound");

		expect(document.querySelector(trigger("Generation settings"))).toBeNull();
		expect(document.querySelector(trigger("Playback settings"))).not.toBeNull();
	});
});
