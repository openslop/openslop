import { isTerminal, JOB_TIMEOUT_MINUTES } from "@/lib/gateway/base";
import { updateJob, type JobPollRow } from "./jobs";

/** The one owner of job deadlines: a live job past its deadline is failed. */
export async function failIfExpired<T extends JobPollRow>(job: T): Promise<T> {
	const minutes = JOB_TIMEOUT_MINUTES[job.connector_type];
	const ageMs = Date.now() - Date.parse(job.created_at);
	if (isTerminal(job.status) || ageMs <= minutes * 60_000) return job;
	const error = `Job timed out after ${minutes} minutes`;
	await updateJob(job.id, { status: "failed", error });
	return { ...job, status: "failed", error };
}
