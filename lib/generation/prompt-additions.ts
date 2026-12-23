import type { GeneratedElement } from "@/lib/canvas/types";
import { isExcluded } from "@/lib/connectors/attributes/prompt-additions";
import type { PromptAdditionLabel } from "@/lib/connectors/types";
import type { BuildContext } from "./graph";

export type ShownAddition = PromptAdditionLabel & {
	/** The plugin's name, which the element's exclusions list. */
	name: string;
	text: string;
	included: boolean;
};

/** What each plugin would add to the element's prompt, excluded or not. */
export function promptAdditions(
	element: GeneratedElement,
	ctx: BuildContext,
): ShownAddition[] {
	return (ctx.registry[element.type].plugins ?? []).flatMap((plugin) => {
		const addition = plugin.promptAddition;
		const text = addition?.text(element, ctx);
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
