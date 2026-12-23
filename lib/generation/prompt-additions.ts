import type { GeneratedElement } from "@/lib/canvas/types";
import { isExcluded } from "@/lib/connectors/attributes/prompt-additions";
import { DEFAULT_CONNECTOR_REGISTRY } from "@/lib/connectors/registry";
import type { PromptAdditionLabel } from "@/lib/connectors/types";

export type ShownAddition = PromptAdditionLabel & {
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
	return plugins.flatMap((plugin) => {
		const addition = plugin.promptAddition;
		const text = addition?.text(nodes);
		if (!addition || !text) return [];
		return [
			{
				...addition,
				name: plugin.name,
				text,
				included: !isExcluded(plugin.name, element),
			},
		];
	});
}
