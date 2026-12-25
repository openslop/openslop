import { assetText } from "@/lib/canvas/assets";
import {
	ART_STYLE_ADDITION,
	isExcluded,
} from "@/lib/connectors/attributes/prompt-additions";
import type { ConnectorPlugin, PromptAddition } from "@/lib/connectors/types";
import type { Read } from "@/lib/generation/declare";

const ART_STYLE = "the art style";

const promptAddition: PromptAddition = {
	label: "Art style",
	asset: "asset_style",
};

/** Read only while included, so an element that excludes it never stales on it. */
const includedStyle: Read = (element, { canvas }) => ({
	[ART_STYLE]: isExcluded(ART_STYLE_ADDITION, element)
		? undefined
		: assetText(canvas, promptAddition.asset),
});

export function createArtStylePlugin(): ConnectorPlugin<{ prompt: string }> {
	return {
		name: ART_STYLE_ADDITION,
		promptAddition,
		reads: [includedStyle],
		transformPrompt(prompt, ctx) {
			const style = ctx.reads?.[ART_STYLE];
			return style ? `${style}. ${prompt}` : prompt;
		},
	};
}
