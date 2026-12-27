import { Palette, PaletteOff } from "@/components/ui/icon";
import { assetText } from "@/lib/canvas/assets";
import type { ConnectorPlugin, PluginToggle } from "@/lib/connectors/types";

const ART_STYLE = "the art style";

const toggle: PluginToggle = {
	label: "Art style",
	icon: Palette,
	offIcon: PaletteOff,
	asset: "asset_style",
};

export function createArtStylePlugin(): ConnectorPlugin<{ prompt: string }> {
	return {
		name: "art-style",
		toggle,
		reads: [
			(_, { canvas }) => ({
				[ART_STYLE]: assetText(canvas, toggle.asset),
			}),
		],
		transformPrompt(prompt, ctx) {
			const style = ctx.reads?.[ART_STYLE];
			return style ? `${style}. ${prompt}` : prompt;
		},
	};
}
