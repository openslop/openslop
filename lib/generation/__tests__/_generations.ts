import type { AssetResult } from "@/lib/connectors/types";
import {
	EMPTY_GENERATION,
	type ElementGeneration,
	type FailedVersion,
	type GenerationJob,
	type Outcome,
	type ReadyVersion,
} from "../element-generation";
import { inputsFor } from "./_graph";

type ReadyFields = Partial<Omit<ReadyVersion, "state" | "result">>;

const ID = "version";

/** An image result made from the default inputs, unless told otherwise. */
export const versionWith = (
	result: AssetResult,
	fields: ReadyFields = {},
): ReadyVersion => ({
	state: "ready",
	id: ID,
	result,
	inputs: inputsFor(),
	connectorType: "image",
	pinned: false,
	...fields,
});

export const failedVersion = (
	error: string,
	fields: Partial<Omit<FailedVersion, "state" | "error">> = {},
): FailedVersion => ({
	state: "failed",
	id: ID,
	error,
	inputs: inputsFor(),
	connectorType: "image",
	...fields,
});

export const generationOf = (
	outcome: Outcome = EMPTY_GENERATION.outcome,
	job: GenerationJob | null = EMPTY_GENERATION.job,
): ElementGeneration => ({ job, outcome });

export const readyGeneration = (
	result: AssetResult,
	fields: ReadyFields = {},
	job?: GenerationJob | null,
): ElementGeneration => generationOf(versionWith(result, fields), job);
