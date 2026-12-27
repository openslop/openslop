import { Palette } from "@/components/ui/icon";
import { assetText } from "@/lib/canvas/assets";
import type { ConnectorPlugin, PromptAddition } from "@/lib/connectors/types";

const ART_STYLE = "the art style";

const promptAddition: PromptAddition = {
	label: "Art style",
	icon: Palette,
	asset: "asset_style",
};

export function createArtStylePlugin(): ConnectorPlugin<{ prompt: string }> {
	return {
		name: "art-style",
		promptAddition,
		reads: [
			(_, { canvas }) => ({
				[ART_STYLE]: assetText(canvas, promptAddition.asset),
			}),
		],
		transformPrompt(prompt, ctx) {
			const style = ctx.reads?.[ART_STYLE];
			return style ? `${style}. ${prompt}` : prompt;
		},
	};
}
