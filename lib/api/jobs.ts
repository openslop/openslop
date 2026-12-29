import "server-only";
import isUndefined from "lodash/isUndefined";
import omitBy from "lodash/omitBy";
import { z } from "zod";
import type { BundleResponse } from "./asset-bundle";
import { JobRowSchema } from "./job-row";
import {
	ASSET_CONNECTOR_TYPES,
	type ConnectorType,
} from "@/lib/connectors/types";
import { type JobStatus, LIVE_STATUSES } from "@/lib/gateway/base";
import { selectColumns } from "@/lib/supabase/select-columns";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

const AssetJobRowSchema = JobRowSchema.extend({
	connector_type: z.enum(ASSET_CONNECTOR_TYPES),
});

export type AssetJobRow = z.infer<typeof AssetJobRowSchema>;

/** What the poll answers with, plus what the deadline reads. */
const JobPollRowSchema = AssetJobRowSchema.pick({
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
	request: z.infer<typeof JobRowSchema>["request"];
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
		.in("connector_type", ASSET_CONNECTOR_TYPES)
		.maybeSingle();
	if (error) throw new Error(`Failed to load job: ${error.message}`);
	return data ? JobPollRowSchema.parse(data) : null;
}

export async function loadJobForProcessing(
	jobId: string,
): Promise<AssetJobRow | null> {
	const supabase = createServiceClient();
	const { data, error } = await supabase
		.from("jobs")
		.select("*")
		.eq("id", jobId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load job: ${error.message}`);
	return data ? AssetJobRowSchema.parse(data) : null;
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
		status: JobStatus;
		result?: BundleResponse;
		error?: string;
		metadata?: Record<string, unknown>;
		cost_usd?: number;
	},
): Promise<void> {
	const update = omitBy(patch, isUndefined);
	const supabase = createServiceClient();
	const { error } = await supabase
		.from("jobs")
		.update(update)
		.eq("id", jobId)
		.in("status", LIVE_STATUSES);
	if (error) throw new Error(`Failed to update job: ${error.message}`);
}
