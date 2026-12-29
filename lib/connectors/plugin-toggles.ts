import xor from "lodash/xor";
import { assetText } from "@/lib/canvas/assets";
import type { CanvasElement, GeneratableElement } from "@/lib/canvas/types";
import type { AttributeDef } from "./attributes/schema";
import type { ConnectorPlugin, PluginToggle } from "./types";

const DISABLED_PLUGINS_ATTR = "disabledPlugins";

export const disabledPluginsDef: AttributeDef = {
	key: DISABLED_PLUGINS_ATTR,
	label: "Disabled plugins",
};

/** Comma-separated plugin names. */
const disabledPlugins = (element: CanvasElement): string[] =>
	(element.generationAttributes?.[DISABLED_PLUGINS_ATTR] ?? "")
		.split(",")
		.filter(Boolean);

/** Only a plugin with a toggle can be switched off. */
const isEnabled = (
	{ name, toggle }: ConnectorPlugin,
	element: CanvasElement,
): boolean => !toggle || !disabledPlugins(element).includes(name);

export const enabledPlugins = (
	plugins: readonly ConnectorPlugin[],
	element: CanvasElement,
): ConnectorPlugin[] => plugins.filter((plugin) => isEnabled(plugin, element));

export const togglePlugin = (plugin: string, element: CanvasElement) => ({
	[DISABLED_PLUGINS_ATTR]:
		xor(disabledPlugins(element), [plugin]).join(",") || null,
});

export type ShownToggle = PluginToggle & {
	name: string;
	text: string;
	enabled: boolean;
};

/** Only those whose asset has text. */
export function pluginToggles(
	plugins: readonly ConnectorPlugin[],
	element: GeneratableElement,
	nodes: readonly unknown[],
): ShownToggle[] {
	return plugins.flatMap((plugin) => {
		const { name, toggle } = plugin;
		const text = toggle && assetText(nodes, toggle.asset);
		if (!text) return [];
		return [{ ...toggle, name, text, enabled: isEnabled(plugin, element) }];
	});
}
