// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { element } from "@/lib/canvas/__tests__/_assets";
import { attributeSchemaFor } from "@/lib/canvas/element-connector";
import type { ContentType } from "@/lib/canvas/types";
import {
	PREVIOUS_VISUAL,
	START_FRAME_ATTR,
} from "@/lib/connectors/video/start-frame";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import {
	GenerationSettingsMenu,
	PlaybackSettingsMenu,
} from "../element-settings";

const trigger = (title: string) => `button[aria-label="${title}"]`;

let canvas: ReturnType<typeof mountOnCanvas>;

const mount = (type: ContentType, attributes?: Record<string, string>) => {
	const mounted = element("el", type, "", attributes);
	canvas = mountOnCanvas([mounted]);
	canvas.render(
		<TooltipProvider>
			<GenerationSettingsMenu element={mounted} />
			<PlaybackSettingsMenu element={mounted} />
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

describe("ElementSettings", () => {
	const { generationSettingsDefs, layoutSettingsDefs } =
		attributeSchemaFor("speech");

	it.each([
		{ title: "Generation settings", defs: generationSettingsDefs },
		{ title: "Playback settings", defs: layoutSettingsDefs },
	])("lists only its own attributes under $title", async ({ title, defs }) => {
		mount("speech");

		await click(trigger(title));

		expect(listedLabels()).toEqual(defs.map(({ label }) => label));
	});

	const roomyMenu = () => click(`${trigger("Generation settings")}.hidden`);
	const videoLabels = attributeSchemaFor("video").generationSettingsDefs.map(
		({ label }) => label,
	);

	it("keeps out of the roomy header's menu what the header lays flat", async () => {
		mount("video", { [START_FRAME_ATTR]: PREVIOUS_VISUAL });
		await roomyMenu();

		expect(listedLabels()).toEqual(
			videoLabels.filter(
				(label) => !["Start frame", "References"].includes(label),
			),
		);
	});

	it("keeps a start frame of none in the roomy header's menu", async () => {
		mount("video");
		await roomyMenu();

		expect(listedLabels()).toEqual(
			videoLabels.filter((label) => label !== "References"),
		);
	});

	it("leaves out a menu with nothing in it", () => {
		mount("sound");

		expect(document.querySelector(trigger("Generation settings"))).toBeNull();
		expect(document.querySelector(trigger("Playback settings"))).not.toBeNull();
	});
});
