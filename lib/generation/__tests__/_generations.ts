import type { AssetResult } from "@/lib/connectors/types";
import {
	EMPTY_GENERATION,
	type ElementGeneration,
	type Version,
	type GenerationStatus,
	type Outcome,
} from "../element-generation";
import { inputsFor } from "./_graph";

/** An image result made from the default inputs, unless told otherwise. */
export const versionWith = (
	result: AssetResult,
	fields: Partial<Omit<Version, "result">> = {},
): Version => ({
	result,
	inputs: inputsFor(),
	connectorType: "image",
	pinned: false,
	...fields,
});

export const readyOutcome = (
	result: AssetResult,
	fields: Partial<Omit<Version, "result">> = {},
): Outcome => ({ state: "ready", ...versionWith(result, fields) });

export const generationOf = (
	outcome: Outcome = EMPTY_GENERATION.outcome,
	status: GenerationStatus = EMPTY_GENERATION.status,
): ElementGeneration => ({ status, outcome });

export const readyGeneration = (
	result: AssetResult,
	fields: Partial<Omit<Version, "result">> = {},
	status?: GenerationStatus,
): ElementGeneration => generationOf(readyOutcome(result, fields), status);
