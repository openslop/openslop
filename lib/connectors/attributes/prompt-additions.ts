import xor from "lodash/xor";
import { z } from "zod";
import type { CanvasElement } from "@/lib/canvas/types";
import type { AttributeDef } from "./schema";

const EXCLUDED_ADDITIONS_ATTR = "excludedAdditions";
export const ART_STYLE_ADDITION = "art-style";

const excludedAdditions = (element: CanvasElement): string[] =>
	(element.generationAttributes?.[EXCLUDED_ADDITIONS_ATTR] ?? "")
		.split(",")
		.filter(Boolean);

export const isExcluded = (plugin: string, element: CanvasElement): boolean =>
	excludedAdditions(element).includes(plugin);

/** The attribute change that excludes the plugin's addition, or includes it again. */
export const toggleExcluded = (plugin: string, element: CanvasElement) => ({
	[EXCLUDED_ADDITIONS_ATTR]:
		xor(excludedAdditions(element), [plugin]).join(",") || null,
});

export const excludedAdditionsDef: AttributeDef = {
	key: EXCLUDED_ADDITIONS_ATTR,
	label: "Excluded from the prompt",
	edit: {
		kind: "text",
		value: z
			.string()
			.describe(
				`Prompt additions this element excludes, comma-separated: ${ART_STYLE_ADDITION} is the project's art style.`,
			),
	},
	hidden: true,
};
