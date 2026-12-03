import {
	isGenerationActive,
	type ElementSnapshot,
} from "@/lib/generation/snapshots";

export type ElementState = {
	id: string;
	state:
		| "ungenerated"
		| "queued"
		| "generating"
		| "generated"
		| "stale"
		| "failed"
		| "uploaded";
	/** The stale reason or the failure error, in the words the canvas shows. */
	detail?: string;
};

export function elementState(
	id: string,
	{ job, outcome }: ElementSnapshot,
	staleReason: string | null,
): ElementState {
	if (isGenerationActive(job)) return { id, state: job.status };
	switch (outcome.state) {
		case "empty":
			return { id, state: "ungenerated" };
		case "failed":
			return { id, state: "failed", detail: outcome.error };
		case "ready":
			if (outcome.version.result.uploaded) return { id, state: "uploaded" };
			if (staleReason) return { id, state: "stale", detail: staleReason };
			return { id, state: "generated" };
	}
}
