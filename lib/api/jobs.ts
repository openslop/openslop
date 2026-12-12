import isUndefined from "lodash/isUndefined";
import omitBy from "lodash/omitBy";
import { z } from "zod";
import { BundleResponseSchema, type BundleResponse } from "./asset-bundle";
import type { ConnectorType } from "@/lib/connectors/types";
import { modelRefSchema } from "@/lib/connectors/models";
import { ElementTypeSchema } from "@/lib/canvas/types";
import {
	isTerminal,
	JOB_STATUSES,
	type JobElement,
	type JobStatus,
} from "@/lib/gateway/base";
import { GenerationInputsSchema } from "@/lib/generation/inputs";
import {
	recordedResult,
	SERVER_RECORDED_TYPES,
	type ElementJob,
} from "@/lib/generation/recorded-job";
import type { CommittedVersion } from "@/lib/generation/versions";
import {
	ELEMENT_HISTORY_TABLE,
	toRow,
} from "@/lib/project/element-history-row";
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
	element_id: z.string().nullable(),
	element_type: ElementTypeSchema.nullable(),
	inputs: GenerationInputsSchema.nullable(),
	created_at: z.string(),
	updated_at: z.string(),
});

export type JobRow = z.infer<typeof JobRowSchema>;

type ElementColumns = Pick<JobRow, "element_id" | "element_type" | "inputs">;

/** The migration keeps the three columns set together. */
export const jobElement = ({
	element_id,
	element_type,
	inputs,
}: ElementColumns): JobElement | null =>
	element_id && element_type && inputs
		? { id: element_id, type: element_type, inputs }
		: null;

const elementColumns = (element?: JobElement): ElementColumns => ({
	element_id: element?.id ?? null,
	element_type: element?.type ?? null,
	inputs: element?.inputs ?? null,
});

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
	element?: JobElement;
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
			...elementColumns(input.element),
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
	const { error } = await supabase.from("jobs").update(update).eq("id", jobId);
	if (error) throw new Error(`Failed to update job: ${error.message}`);
}

const LIVE_STATUSES = JOB_STATUSES.filter((status) => !isTerminal(status));

/** A job still making this element from these inputs on this model, which a second Generate joins. */
export async function findLiveElementJob(input: {
	userId: string;
	projectId: string;
	connectorType: JobConnectorType;
	request: JobRow["request"];
	element: JobElement;
}): Promise<{ id: string } | null> {
	const supabase = createServiceClient();
	const { data, error } = await supabase
		.from("jobs")
		.select("id")
		.eq("user_id", input.userId)
		.eq("project_id", input.projectId)
		.eq("connector_type", input.connectorType)
		.eq("element_id", input.element.id)
		.eq("inputs", JSON.stringify(input.element.inputs))
		.eq("request->>provider", input.request.provider)
		.eq("request->>model", input.request.model)
		.in("status", LIVE_STATUSES)
		.order("created_at", { ascending: false })
		.limit(1)
		.maybeSingle();
	if (error) throw new Error(`Failed to find a live job: ${error.message}`);
	return data;
}

const ElementJobRowSchema = JobRowSchema.pick({
	id: true,
	status: true,
	result: true,
	error: true,
	cost_usd: true,
}).extend({
	connector_type: z.enum(SERVER_RECORDED_TYPES),
	element_id: z.string(),
	element_type: ElementTypeSchema,
	inputs: GenerationInputsSchema,
});

type ElementJobRow = z.infer<typeof ElementJobRowSchema>;

function toElementJob(row: ElementJobRow): ElementJob {
	const { connector_type: connectorType } = row;
	const job = {
		jobId: row.id,
		connectorType,
		element: { id: row.element_id, type: row.element_type, inputs: row.inputs },
	};
	switch (row.status) {
		case "pending":
		case "processing":
			return { ...job, state: "running" };
		case "failed":
			return {
				...job,
				state: "failed",
				error: row.error ?? "Generation failed",
			};
		case "completed":
			if (!row.result)
				throw new Error(`Job ${row.id} completed without a result`);
			return {
				...job,
				state: "recorded",
				result: recordedResult(connectorType, row.result, row.cost_usd),
			};
	}
}

/**
 * Each element's newest job that is still running or settled after the
 * project was last saved, which is what the saved project cannot know about.
 */
export async function loadElementJobs(
	projectId: string,
	savedAt: string,
): Promise<ElementJob[]> {
	const supabase = await createClient();
	const { data, error } = await supabase
		.from("latest_element_jobs")
		.select(selectColumns(ElementJobRowSchema))
		.eq("project_id", projectId)
		.in("connector_type", SERVER_RECORDED_TYPES)
		.or(`status.in.(${LIVE_STATUSES.join(",")}),updated_at.gt."${savedAt}"`);
	if (error) throw new Error(`Failed to load element jobs: ${error.message}`);
	return z.array(ElementJobRowSchema).parse(data).map(toElementJob);
}

/** Writes the same row the browser would write for this version. */
export async function recordElementVersion(
	projectId: string,
	version: CommittedVersion,
): Promise<void> {
	const supabase = createServiceClient();
	const { error } = await supabase
		.from(ELEMENT_HISTORY_TABLE)
		.upsert(toRow(projectId, version), { onConflict: "id" });
	if (error) throw new Error(`Failed to record the version: ${error.message}`);
}
