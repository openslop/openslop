import type { ElementGeneration } from "@/lib/generation/element-generation";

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

export const describeStates = (states: ElementState[]): string =>
	states
		.map(
			({ id, state, detail }) =>
				`- ${id}: ${state}${detail ? ` (${detail})` : ""}`,
		)
		.join("\n");

export function elementState(
	id: string,
	{ job, outcome }: ElementGeneration,
	staleReason: string | null,
): ElementState {
	if (job !== null) return { id, state: job.state };
	switch (outcome.state) {
		case "empty":
			return { id, state: "ungenerated" };
		case "failed":
			return { id, state: "failed", detail: outcome.error };
		case "ready":
			if (outcome.result.uploaded) return { id, state: "uploaded" };
			if (staleReason) return { id, state: "stale", detail: staleReason };
			return { id, state: "generated" };
	}
}
