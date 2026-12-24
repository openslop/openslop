import { z } from "zod";
import { BundleResponseSchema } from "@/lib/api/asset-bundle";
import type { AssetConnectorType } from "@/lib/connectors/types";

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

export const JOB_TIMEOUT_MINUTES: Record<AssetConnectorType, number> = {
	image: 15,
	music: 15,
	sound: 15,
	captions: 15,
	speech: 15,
	video: 45,
};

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
	generate(params: TParams): Promise<JobSubmission>;
	poll(jobId: string, signal?: AbortSignal): Promise<JobPoll>;
}
