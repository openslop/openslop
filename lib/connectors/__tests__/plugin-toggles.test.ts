import { describe, expect, it } from "vitest";
import { asset, element } from "@/lib/canvas/__tests__/_assets";
import type { GeneratableElement } from "@/lib/canvas/types";
import { createArtStylePlugin } from "../image/plugins/art-style";
import { enabledPlugins, pluginToggles } from "../plugin-toggles";
import { runTransformPrompt } from "../plugins";
import { DEFAULT_CONNECTOR_REGISTRY } from "../registry";
import { pluginCtx, readsOf } from "./_plugin-ctx";

const STYLE = asset("asset_style", { text: "cinematic anime" });
const OFF = { disabledPlugins: "art-style" };

const pluginsOf = (element: GeneratableElement) =>
	DEFAULT_CONNECTOR_REGISTRY[element.type].plugins ?? [];

const togglesOf = (element: GeneratableElement, nodes: unknown[]) =>
	pluginToggles(pluginsOf(element), element, nodes);

describe("pluginToggles", () => {
	it("names the art style by its label, with the text it adds", () => {
		const image = element("img", "image", "a cat");

		expect(togglesOf(image, [STYLE, image])).toEqual([
			expect.objectContaining({
				name: "art-style",
				label: "Art style",
				text: "cinematic anime",
				enabled: true,
			}),
		]);
	});

	it("shows exactly the text the sent prompt gains", async () => {
		const image = element("img", "image", "a cat");
		const canvas = [STYLE, image];
		const [{ text }] = togglesOf(image, canvas);
		const plugin = createArtStylePlugin();

		const sent = await runTransformPrompt(
			[plugin],
			"a cat",
			pluginCtx({ reads: readsOf(plugin, image, canvas) }),
		);

		expect(sent).toBe(`${text}. a cat`);
	});

	it("still shows a plugin switched off, marked off", () => {
		const image = element("img", "image", "a cat", OFF);

		expect(togglesOf(image, [STYLE, image])).toEqual([
			expect.objectContaining({ name: "art-style", enabled: false }),
		]);
	});

	it("lists nothing when the plugin would add nothing", () => {
		const image = element("img", "image", "a cat");

		expect(togglesOf(image, [image])).toEqual([]);
	});

	it("lists nothing for a type with no toggleable plugins", () => {
		const speech = element("sp", "speech", "hello");

		expect(togglesOf(speech, [STYLE, speech])).toEqual([]);
	});
});

describe("enabledPlugins", () => {
	it("drops the plugins an element switched off, and keeps the rest", () => {
		const image = element("img", "image", "a cat", OFF);
		const names = enabledPlugins(pluginsOf(image), image).map(
			({ name }) => name,
		);

		expect(names).not.toContain("art-style");
		expect(names).toHaveLength(pluginsOf(image).length - 1);
	});

	it("keeps a plugin with no toggle, whatever the attribute names", () => {
		const image = element("img", "image", "a cat", {
			disabledPlugins: "dimensions",
		});
		const names = enabledPlugins(pluginsOf(image), image).map(
			({ name }) => name,
		);

		expect(names).toContain("dimensions");
	});
});
