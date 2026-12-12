// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { Dialog } from "@/components/ui/dialog";
import { findAsset } from "@/lib/canvas/assets";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { ART_STYLE_PRESETS } from "@/lib/project/art-styles";
import {
	click,
	mountOnCanvas,
	type,
} from "@/app/components/canvas/__tests__/_mount";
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
	it("writes the typed description to the art style", async () => {
		canvas = mountOnCanvas();
		await canvas.render(
			<Dialog open>
				<ArtStyleDialog onClose={() => {}} />
			</Dialog>,
		);
		const field = document.body.querySelector("textarea");
		if (!field) throw new Error("no description field");

		await type(field, "ink wash, muted greens");

		expect(styleText()).toBe("ink wash, muted greens");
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
