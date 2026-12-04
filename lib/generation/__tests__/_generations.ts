import type { AssetResult } from "@/lib/connectors/types";
import {
	EMPTY_GENERATION,
	type ElementGeneration,
	type Version,
	type GenerationJob,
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
	job: GenerationJob | null = EMPTY_GENERATION.job,
): ElementGeneration => ({ job, outcome });

export const readyGeneration = (
	result: AssetResult,
	fields: Partial<Omit<Version, "result">> = {},
	job?: GenerationJob | null,
): ElementGeneration => generationOf(readyOutcome(result, fields), job);
