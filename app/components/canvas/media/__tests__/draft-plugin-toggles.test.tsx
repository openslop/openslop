// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import { useSlateSelector } from "slate-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { requireAsset } from "@/lib/canvas/assets";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { AssetEditProvider } from "@/app/components/canvas/elements/named-asset/asset-edit-provider";
import { useDraftPluginToggles } from "../draft-plugin-toggles";

const DRAFT = "asset_media_image";
const STYLE = asset("asset_style", { text: "cinematic anime" });
const CHIP = 'button[aria-label^="Art style"]';

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

function Toggles() {
	const draft = useSlateSelector((editor) =>
		requireAsset(editor.children, DRAFT),
	);
	return useDraftPluginToggles(draft);
}

const mount = (assets = [STYLE]) => {
	canvas = mountOnCanvas([...assets, asset(DRAFT)]);
	return canvas.render(
		<TooltipProvider>
			<AssetEditProvider>
				<Toggles />
			</AssetEditProvider>
		</TooltipProvider>,
	);
};

const chipLabel = () =>
	document.body.querySelector(CHIP)?.getAttribute("aria-label");
const draftAttributes = () =>
	requireAsset(canvas.editor.children, DRAFT).generationAttributes;

describe("useDraftPluginToggles", () => {
	it("shows nothing when no plugin can be switched off", async () => {
		await mount([]);

		expect(document.body.querySelector(CHIP)).toBeNull();
	});

	it("shows the art style and the text it adds", async () => {
		await mount();
		expect(chipLabel()).toBe("Art style: on");

		await click(CHIP);

		expect(document.body.textContent).toContain("cinematic anime");
	});

	it("switches it off for this draft, then back on", async () => {
		await mount();
		await click(CHIP);

		await click('[role="switch"]');
		expect(draftAttributes()).toMatchObject({ disabledPlugins: "art-style" });
		expect(chipLabel()).toBe("Art style: off");

		await click('[role="switch"]');
		expect(draftAttributes()).not.toHaveProperty("disabledPlugins");
	});
});
