import "server-only";
import isUndefined from "lodash/isUndefined";
import omitBy from "lodash/omitBy";
import { z } from "zod";
import { BundleResponseSchema, type BundleResponse } from "./asset-bundle";
import type { ConnectorType } from "@/lib/connectors/types";
import { modelRefSchema } from "@/lib/connectors/models";
import {
	JOB_STATUSES,
	type JobStatus,
	LIVE_STATUSES,
} from "@/lib/gateway/base";
import { selectColumns } from "@/lib/supabase/select-columns";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

/** What an asset route queues. */
export const JOB_CONNECTOR_TYPES = [
	"image",
	"music",
	"sfx",
	"stt",
	"tts",
	"video",
] as const;

export type JobConnectorType = (typeof JOB_CONNECTOR_TYPES)[number];

const JobRowSchema = z.object({
	id: z.string(),
	user_id: z.string(),
	project_id: z.string().nullable(),
	connector_type: z.enum(JOB_CONNECTOR_TYPES),
	status: z.enum(JOB_STATUSES),
	request: modelRefSchema.loose(),
	result: BundleResponseSchema.nullable(),
	metadata: z.record(z.string(), z.unknown()),
	error: z.string().nullable(),
	cost_usd: z.number().nullable(),
	created_at: z.string(),
	updated_at: z.string(),
});

export type JobRow = z.infer<typeof JobRowSchema>;

/** What the poll answers with, plus what the deadline reads. */
const JobPollRowSchema = JobRowSchema.pick({
	id: true,
	connector_type: true,
	status: true,
	result: true,
	error: true,
	cost_usd: true,
	created_at: true,
});

export type JobPollRow = z.infer<typeof JobPollRowSchema>;

const JOB_POLL_COLUMNS = selectColumns(JobPollRowSchema);

export async function createJob(input: {
	userId: string;
	projectId?: string | null;
	connectorType: ConnectorType;
	request: JobRow["request"];
	status?: JobStatus;
}): Promise<{ id: string }> {
	const supabase = createServiceClient();
	const { data, error } = await supabase
		.from("jobs")
		.insert({
			user_id: input.userId,
			project_id: input.projectId ?? null,
			connector_type: input.connectorType,
			request: input.request,
			status: input.status,
		})
		.select("id")
		.single();
	if (error) throw new Error(`Failed to create job: ${error.message}`);
	return { id: data.id };
}

export async function getJob(
	jobId: string,
	userId: string,
): Promise<JobPollRow | null> {
	const supabase = await createClient();
	const { data, error } = await supabase
		.from("jobs")
		.select(JOB_POLL_COLUMNS)
		.eq("id", jobId)
		.eq("user_id", userId)
		.in("connector_type", JOB_CONNECTOR_TYPES)
		.maybeSingle();
	if (error) throw new Error(`Failed to load job: ${error.message}`);
	return data ? JobPollRowSchema.parse(data) : null;
}

export async function loadJobForProcessing(
	jobId: string,
): Promise<JobRow | null> {
	const supabase = createServiceClient();
	const { data, error } = await supabase
		.from("jobs")
		.select("*")
		.eq("id", jobId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load job: ${error.message}`);
	return data ? JobRowSchema.parse(data) : null;
}

export async function claimJob(jobId: string): Promise<boolean> {
	const supabase = createServiceClient();
	const { data, error } = await supabase
		.from("jobs")
		.update({ status: "processing" })
		.eq("id", jobId)
		.eq("status", "pending")
		.select("id");
	if (error) throw new Error(`Failed to claim job: ${error.message}`);
	return data.length > 0;
}

export async function updateJob(
	jobId: string,
	patch: {
		status?: JobStatus;
		result?: BundleResponse;
		error?: string;
		metadata?: Record<string, unknown>;
		cost_usd?: number;
	},
): Promise<void> {
	const update = omitBy(patch, isUndefined);
	if (Object.keys(update).length === 0) return;
	const supabase = createServiceClient();
	const { error } = await supabase
		.from("jobs")
		.update(update)
		.eq("id", jobId)
		.in("status", LIVE_STATUSES);
	if (error) throw new Error(`Failed to update job: ${error.message}`);
}
