import type { AssetResult } from "@/lib/connectors/types";
import {
	EMPTY_SNAPSHOT,
	type ElementSnapshot,
	type Held,
	type Job,
	type Outcome,
} from "../snapshots";
import { inputsFor } from "./_graph";

/** An image result made from the default inputs, unless told otherwise. */
export const heldOutcome = (
	result: AssetResult,
	fields: Partial<Omit<Held, "result">> = {},
): Outcome => ({
	state: "held",
	held: {
		result,
		inputs: inputsFor(),
		connectorType: "image",
		pinned: false,
		...fields,
	},
});

export const failedOutcome = (error: string): Outcome => ({
	state: "failed",
	error,
});

export const snapshotOf = (
	outcome: Outcome = EMPTY_SNAPSHOT.outcome,
	job: Job = EMPTY_SNAPSHOT.job,
): ElementSnapshot => ({ job, outcome });

export const heldSnapshot = (
	result: AssetResult,
	fields: Partial<Omit<Held, "result">> = {},
	job?: Job,
): ElementSnapshot => snapshotOf(heldOutcome(result, fields), job);
