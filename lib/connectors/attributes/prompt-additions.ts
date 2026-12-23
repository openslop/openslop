import { z } from "zod";
import type { CanvasElement } from "@/lib/canvas/types";
import type { AttributeDef } from "./schema";

export const EXCLUDED_ADDITIONS_ATTR = "excludedAdditions";

export const excludedAdditions = (element: CanvasElement): string[] =>
	(element.generationAttributes?.[EXCLUDED_ADDITIONS_ATTR] ?? "")
		.split(",")
		.filter(Boolean);

export const serializeExcludedAdditions = (names: string[]): string | null =>
	names.length ? names.join(",") : null;

export const isExcluded = (plugin: string, element: CanvasElement): boolean =>
	excludedAdditions(element).includes(plugin);

export const excludedAdditionsDef: AttributeDef = {
	key: EXCLUDED_ADDITIONS_ATTR,
	label: "Excluded from the prompt",
	edit: {
		kind: "text",
		value: z
			.string()
			.describe(
				"Prompt additions this element leaves out, comma-separated: art-style is the project's art style.",
			),
	},
	hidden: true,
};
