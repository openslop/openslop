import { assetText } from "@/lib/canvas/assets";
import { isExcluded } from "@/lib/connectors/attributes/prompt-additions";
import type { ConnectorPlugin, PromptAddition } from "@/lib/connectors/types";
import type { Read } from "@/lib/generation/declare";

const NAME = "art-style";
const ART_STYLE = "the art style";

const promptAddition: PromptAddition = {
	label: "Art style",
	asset: "asset_style",
	text: (_, { canvas }) => assetText(canvas, "asset_style"),
};

/** Read only while included, so an element that excludes it never stales on it. */
const includedStyle: Read = (element, ctx) => ({
	[ART_STYLE]: isExcluded(NAME, element)
		? undefined
		: promptAddition.text(element, ctx),
});

export function createArtStylePlugin(): ConnectorPlugin<{ prompt: string }> {
	return {
		name: NAME,
		promptAddition,
		reads: [includedStyle],
		transformPrompt(prompt, ctx) {
			const style = ctx.reads?.[ART_STYLE];
			return style ? `${style}. ${prompt}` : prompt;
		},
	};
}
