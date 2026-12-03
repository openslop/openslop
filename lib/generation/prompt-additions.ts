import { resolveElementConnector } from "@/lib/canvas/element-connector";
import type { GeneratedElement } from "@/lib/canvas/types";
import { isLeftOff } from "@/lib/connectors/attributes/prompt-additions";
import type { PromptAddition } from "@/lib/connectors/types";
import type { BuildContext } from "./graph";
import { pluginRecords } from "./generation-graph";

export type ShownAddition = Pick<PromptAddition, "label" | "asset"> & {
	/** The plugin's name, which the element's exclusions list. */
	name: string;
	text: string;
	included: boolean;
};

/** What each plugin would add to the element's prompt, read as if none were left off. */
export function promptAdditions(
	element: GeneratedElement,
	ctx: BuildContext,
): ShownAddition[] {
	const { config } = resolveElementConnector(element, ctx.registry, ctx.canvas);
	return (config.plugins ?? []).flatMap((plugin) => {
		const addition = plugin.promptAddition;
		const text = addition?.text(pluginRecords([plugin], "reads", element, ctx));
		if (!addition || !text) return [];
		return [
			{
				name: plugin.name,
				label: addition.label,
				asset: addition.asset,
				text,
				included: !isLeftOff(plugin, element),
			},
		];
	});
}
