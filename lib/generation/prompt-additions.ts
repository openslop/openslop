import { assetText } from "@/lib/canvas/assets";
import type { GeneratedElement } from "@/lib/canvas/types";
import { isExcluded } from "@/lib/connectors/attributes/prompt-additions";
import { DEFAULT_CONNECTOR_REGISTRY } from "@/lib/connectors/registry";
import type { PromptAddition } from "@/lib/connectors/types";

export type ShownAddition = PromptAddition & {
	/** The plugin's name, which the element's exclusions list. */
	name: string;
	text: string;
	included: boolean;
};

/** What each plugin would add to the element's prompt, excluded or not. */
export function promptAdditions(
	element: GeneratedElement,
	nodes: readonly unknown[],
): ShownAddition[] {
	const { plugins = [] } = DEFAULT_CONNECTOR_REGISTRY[element.type];
	return plugins.flatMap(({ name, promptAddition }) => {
		if (!promptAddition) return [];
		const text = assetText(nodes, promptAddition.asset);
		if (!text) return [];
		const included = !isExcluded(name, element);
		return [{ ...promptAddition, name, text, included }];
	});
}
