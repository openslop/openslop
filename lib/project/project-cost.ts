"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { JobRowSchema } from "@/lib/api/job-row";
import { selectColumns } from "@/lib/supabase/select-columns";
import { useLiveRead } from "@/lib/supabase/use-live-read";

export async function readProjectCostUsd(
	supabase: SupabaseClient,
	projectId: string,
): Promise<number> {
	const { data, error } = await supabase.rpc("project_cost_usd", {
		project_id: projectId,
	});
	if (error) throw new Error(`Failed to read project cost: ${error.message}`);
	// PostgREST can send a numeric as a string to keep its precision.
	return z.coerce.number().parse(data);
}

/** Undefined until the first read lands. */
export const useProjectCostUsd = (projectId: string): number | undefined =>
	useLiveRead(
		(supabase) => readProjectCostUsd(supabase, projectId),
		[{ table: "jobs", filter: `project_id=eq.${projectId}` }],
	);

const CostedJobSchema = JobRowSchema.pick({
	id: true,
	connector_type: true,
	status: true,
	request: true,
	cost_usd: true,
	created_at: true,
}).extend({ cost_usd: z.number() });

export type CostedJob = z.infer<typeof CostedJobSchema>;

const COSTED_JOB_COLUMNS = selectColumns(CostedJobSchema);
const PAGE_SIZE = 1000;

export async function readProjectCostedJobs(
	supabase: SupabaseClient,
	projectId: string,
): Promise<CostedJob[]> {
	const jobs: CostedJob[] = [];
	for (let offset = 0; ; offset += PAGE_SIZE) {
		const { data, error } = await supabase
			.from("jobs")
			.select(COSTED_JOB_COLUMNS)
			.eq("project_id", projectId)
			.not("cost_usd", "is", null)
			.order("created_at", { ascending: false })
			.order("id", { ascending: false })
			.range(offset, offset + PAGE_SIZE - 1);
		if (error)
			throw new Error(`Failed to read project costed jobs: ${error.message}`);
		const page = CostedJobSchema.array().parse(data);
		jobs.push(...page);
		if (page.length < PAGE_SIZE) return jobs;
	}
}

export const useProjectCostedJobs = (
	projectId: string,
): CostedJob[] | undefined =>
	useLiveRead(
		(supabase) => readProjectCostedJobs(supabase, projectId),
		[{ table: "jobs", filter: `project_id=eq.${projectId}` }],
	);
