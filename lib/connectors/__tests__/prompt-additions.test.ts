import { describe, expect, it } from "vitest";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import { createArtStylePlugin } from "../image/plugins/art-style";
import { runTransformPrompt } from "../plugins";
import { pluginCtx, readsOf } from "./_plugin-ctx";
import type { GeneratableElement } from "@/lib/canvas/types";
import { promptAdditions } from "../prompt-additions";
import { DEFAULT_CONNECTOR_REGISTRY } from "../registry";

const STYLE = asset("asset_style", { text: "cinematic anime" });

const additionsOf = (element: GeneratableElement, nodes: unknown[]) =>
	promptAdditions(
		DEFAULT_CONNECTOR_REGISTRY[element.type].plugins ?? [],
		element,
		nodes,
	);

describe("promptAdditions", () => {
	it("names the art style by its label, with the text it adds", () => {
		const image = element("img", "image", "a cat");

		expect(additionsOf(image, [STYLE, image])).toEqual([
			expect.objectContaining({
				name: "art-style",
				label: "Art style",
				text: "cinematic anime",
				included: true,
			}),
		]);
	});

	it("shows exactly the text the sent prompt gains", async () => {
		const image = element("img", "image", "a cat");
		const canvas = [STYLE, image];
		const [{ text }] = additionsOf(image, canvas);
		const plugin = createArtStylePlugin();

		const sent = await runTransformPrompt(
			[plugin],
			"a cat",
			pluginCtx({ reads: readsOf(plugin, image, canvas) }),
		);

		expect(sent).toBe(`${text}. a cat`);
	});

	it("still shows an excluded addition, marked as not included", () => {
		const image = element("img", "image", "a cat", {
			excludedAdditions: "art-style",
		});

		expect(additionsOf(image, [STYLE, image])).toEqual([
			expect.objectContaining({ name: "art-style", included: false }),
		]);
	});

	it("lists nothing when the plugin would add nothing", () => {
		const image = element("img", "image", "a cat");

		expect(additionsOf(image, [image])).toEqual([]);
	});

	it("lists nothing for a type with no prompt additions", () => {
		const speech = element("sp", "speech", "hello");

		expect(additionsOf(speech, [STYLE, speech])).toEqual([]);
	});
});
