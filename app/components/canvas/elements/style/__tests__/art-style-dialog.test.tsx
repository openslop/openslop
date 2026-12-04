// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { Dialog } from "@/components/ui/dialog";
import { references } from "@/lib/canvas/__tests__/_assets";
import { findAsset } from "@/lib/canvas/assets";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { ART_STYLE_PRESETS } from "@/lib/project/art-styles";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { ArtStyleDialog } from "../art-style-dialog";

vi.mock("@/lib/components/image-with-shimmer", () => ({
	ImageWithShimmer: () => null,
}));

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

const styleText = () => {
	const style = findAsset(canvas.editor.children, "asset_style");
	return style && getElementBodyText(style);
};

describe("ArtStyleDialog", () => {
	it("holds only the description and presets, never references or avatars", async () => {
		canvas = mountOnCanvas([references("https://img/reference.png")]);
		await canvas.render(
			<Dialog open>
				<ArtStyleDialog onClose={() => {}} />
			</Dialog>,
		);

		expect(document.body.querySelector("textarea")).not.toBeNull();
		expect(
			Array.from(
				document.body.querySelectorAll("section[aria-label]"),
				(each) => each.getAttribute("aria-label"),
			),
		).toEqual(["Presets"]);
		expect(document.body.querySelector('img[src*="reference"]')).toBeNull();
	});

	it("sets the art style from a preset", async () => {
		canvas = mountOnCanvas();
		await canvas.render(
			<Dialog open>
				<ArtStyleDialog onClose={() => {}} />
			</Dialog>,
		);
		const [preset] = ART_STYLE_PRESETS;
		await click(`button[title="${preset.description}"]`);

		expect(styleText()).toBe(preset.description);
	});
});
