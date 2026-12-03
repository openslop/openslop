import type { AssetResult } from "@/lib/connectors/types";
import {
	EMPTY_SNAPSHOT,
	type ElementSnapshot,
	type Version,
	type Job,
	type Outcome,
} from "../snapshots";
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
): Outcome => ({ state: "ready", version: versionWith(result, fields) });

export const snapshotOf = (
	outcome: Outcome = EMPTY_SNAPSHOT.outcome,
	job: Job = EMPTY_SNAPSHOT.job,
): ElementSnapshot => ({ job, outcome });

export const readySnapshot = (
	result: AssetResult,
	fields: Partial<Omit<Version, "result">> = {},
	job?: Job,
): ElementSnapshot => snapshotOf(readyOutcome(result, fields), job);
