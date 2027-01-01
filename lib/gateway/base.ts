import { z } from "zod";
import { BundleResponseSchema } from "@/lib/api/asset-bundle";
import type { JobElement } from "@/lib/generation/inputs";

export const JOB_STATUSES = [
	"pending",
	"processing",
	"completed",
	"failed",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

/** A job in a terminal state will never change again, so stop polling it. */
export function isTerminal(status: JobStatus): boolean {
	return status === "completed" || status === "failed";
}

export const LIVE_STATUSES = JOB_STATUSES.filter(
	(status) => !isTerminal(status),
);

/** Abort with this to cancel the job itself; any other abort only stops watching it. */
export const JOB_CANCELLED = new DOMException(
	"The job was cancelled",
	"AbortError",
);

export const JobSubmissionSchema = z.object({
	jobId: z.string(),
	status: z.enum(JOB_STATUSES),
});

export type JobSubmission = z.infer<typeof JobSubmissionSchema>;

export const JobPollSchema = JobSubmissionSchema.extend({
	result: BundleResponseSchema.nullable(),
	error: z.string().nullable(),
	costUsd: z.number().nullable(),
});

export type JobPoll = z.infer<typeof JobPollSchema>;

export interface AssetGateway<TParams> {
	generate(params: TParams, element?: JobElement): Promise<JobSubmission>;
	poll(jobId: string, signal?: AbortSignal): Promise<JobPoll>;
}
