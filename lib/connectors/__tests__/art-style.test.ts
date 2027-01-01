import { describe, expect, it } from "vitest";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { createArtStylePlugin } from "@/lib/connectors/image/plugins/art-style";
import { runTransformPrompt } from "../plugins";
import { pluginCtx, readsOf } from "./_plugin-ctx";

const plugin = createArtStylePlugin();
const image = createCanvasElement("image", { id: "i1" });

describe("createArtStylePlugin", () => {
	it.each([
		[
			"prepends the style's text",
			[asset("asset_style", { text: "cinematic anime" })],
			"cinematic anime. a cat on a roof",
		],
		["leaves the prompt alone without a style", [], "a cat on a roof"],
		[
			"leaves the prompt alone when the style says nothing",
			[asset("asset_style")],
			"a cat on a roof",
		],
	])("%s", async (_, styles, expected) => {
		const ctx = pluginCtx({
			reads: readsOf(plugin, image, [...styles, image]),
		});
		await expect(
			runTransformPrompt([plugin], "a cat on a roof", ctx),
		).resolves.toBe(expected);
	});
});
