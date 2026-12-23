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

/** Set from the prompt box's addition chips, not the settings popover. */
export const excludedAdditionsDef: AttributeDef = {
	key: EXCLUDED_ADDITIONS_ATTR,
	label: "Excluded from the prompt",
};
