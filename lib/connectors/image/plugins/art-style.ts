import { assetText } from "@/lib/canvas/assets";
import type { ConnectorPlugin, PromptAddition } from "@/lib/connectors/types";

const ART_STYLE = "the art style";

const artStyle: PromptAddition = {
	label: "Art style",
	asset: "asset_style",
	text: (reads) => reads[ART_STYLE],
};

export function createArtStylePlugin(): ConnectorPlugin<{ prompt: string }> {
	return {
		name: "art-style",
		promptAddition: artStyle,
		reads: [
			(_, { canvas }) => ({ [ART_STYLE]: assetText(canvas, "asset_style") }),
		],
		transformPrompt(prompt, ctx) {
			const style = artStyle.text(ctx.reads ?? {});
			return style ? `${style}. ${prompt}` : prompt;
		},
	};
}
