import xor from "lodash/xor";
import { assetText } from "@/lib/canvas/assets";
import type { CanvasElement, GeneratableElement } from "@/lib/canvas/types";
import type { AttributeDef } from "./attributes/schema";
import type { ConnectorPlugin, PromptAddition } from "./types";

const EXCLUDED_ADDITIONS_ATTR = "excludedAdditions";

/** The plugins whose prompt additions a draft leaves out, comma-separated. */
export const excludedAdditionsDef: AttributeDef = {
	key: EXCLUDED_ADDITIONS_ATTR,
	label: "Excluded from the prompt",
};

const excludedAdditions = (element: CanvasElement): string[] =>
	(element.generationAttributes?.[EXCLUDED_ADDITIONS_ATTR] ?? "")
		.split(",")
		.filter(Boolean);

export const isExcluded = (plugin: string, element: CanvasElement): boolean =>
	excludedAdditions(element).includes(plugin);

/** The attribute change that leaves the plugin's addition out, or adds it back. */
export const toggleExcluded = (plugin: string, element: CanvasElement) => ({
	[EXCLUDED_ADDITIONS_ATTR]:
		xor(excludedAdditions(element), [plugin]).join(",") || null,
});

export type ShownAddition = PromptAddition & {
	name: string;
	text: string;
	included: boolean;
};

export function promptAdditions(
	plugins: readonly ConnectorPlugin[],
	element: GeneratableElement,
	nodes: readonly unknown[],
): ShownAddition[] {
	return plugins.flatMap(({ name, promptAddition }) => {
		const text = promptAddition && assetText(nodes, promptAddition.asset);
		if (!text) return [];
		return [
			{ ...promptAddition, name, text, included: !isExcluded(name, element) },
		];
	});
}
