import type { CanvasElement } from "@/lib/canvas/types";
import type { ConnectorPlugin } from "../types";
import type { AttributeDef } from "./schema";

export const EXCLUDED_ADDITIONS_ATTR = "excludedAdditions";

/** The plugins whose prompt additions the element leaves off, by name. */
export const excludedAdditions = (element: CanvasElement): string[] =>
	(element.generationAttributes?.[EXCLUDED_ADDITIONS_ATTR] ?? "")
		.split(",")
		.filter(Boolean);

export const serializeExcludedAdditions = (names: string[]): string | null =>
	names.length ? names.join(",") : null;

/** A left-off addition neither reads nor stales on what it would have added. */
export const isLeftOff = (
	plugin: ConnectorPlugin,
	element: CanvasElement,
): boolean =>
	Boolean(plugin.promptAddition) &&
	excludedAdditions(element).includes(plugin.name);

/** Set from the prompt box's addition chips, not the settings popover. */
export const excludedAdditionsDef: AttributeDef = {
	key: EXCLUDED_ADDITIONS_ATTR,
	label: "Left out of the prompt",
};
