import { describe, expect, it } from "vitest";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import { createArtStylePlugin } from "@/lib/connectors/image/plugins/art-style";
import { runTransformPrompt } from "@/lib/connectors/plugins";
import { promptAdditions } from "../prompt-additions";
import { pluginRecords } from "../generation-graph";
import { buildCtx } from "./_context";

const STYLE = asset("asset_style", { text: "cinematic anime" });

describe("promptAdditions", () => {
	it("names the art style by its label, with the text it adds", () => {
		const image = element("img", "image", "a cat");

		expect(promptAdditions(image, buildCtx([STYLE, image]))).toEqual([
			{
				name: "art-style",
				label: "Art style",
				asset: "asset_style",
				text: "cinematic anime",
				included: true,
			},
		]);
	});

	it("shows exactly the text the sent prompt gains", async () => {
		const image = element("img", "image", "a cat");
		const ctx = buildCtx([STYLE, image]);
		const [{ text }] = promptAdditions(image, ctx);
		const plugin = createArtStylePlugin();

		const sent = await runTransformPrompt([plugin], "a cat", {
			reads: pluginRecords([plugin], "reads", image, ctx),
		});

		expect(sent).toBe(`${text}. a cat`);
	});

	it("still shows an excluded addition, marked as not included", () => {
		const image = element("img", "image", "a cat", {
			excludedAdditions: "art-style",
		});

		expect(promptAdditions(image, buildCtx([STYLE, image]))).toEqual([
			expect.objectContaining({ name: "art-style", included: false }),
		]);
	});

	it("lists nothing when the plugin would add nothing", () => {
		const image = element("img", "image", "a cat");

		expect(promptAdditions(image, buildCtx([image]))).toEqual([]);
	});

	it("lists nothing for a type with no prompt additions", () => {
		const speech = element("sp", "speech", "hello");

		expect(promptAdditions(speech, buildCtx([STYLE, speech]))).toEqual([]);
	});
});
