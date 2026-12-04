import { z } from "zod";
import { vendorParams, type VendorParams } from "@/lib/connectors/models";
import type { ModelRef } from "@/lib/connectors/types";
import { errorMessage } from "@/lib/errors";
import { isTerminal } from "@/lib/gateway/base";
import { chargedUsd, type AssetProvider } from "@/lib/providers/base";
import type { VideoRequest } from "@/lib/providers/video/base";
import type { BundleResponse } from "./asset-bundle";
import { failIfExpired } from "./job-deadline";
import { claimJob, loadJobForProcessing, updateJob, type JobRow } from "./jobs";
import { logger } from "./logger";
import { familyFor, providerForPick } from "./route-families";

const PENDING_RETRY_SECONDS = 5;

export type Redelivery = { delaySeconds: number };

type ProviderReply =
	| { kind: "completed"; result: BundleResponse; costUsd: number }
	| { kind: "pending"; metadata: { providerJobId: string } };

// The route validated each request for its type, so both vendor calls take it as their own params.
async function callProvider(job: JobRow): Promise<ProviderReply> {
	if (job.connector_type === "video") return callVideoProvider(job);
	const provider: AssetProvider<VendorParams<ModelRef>> = await providerForPick(
		job.user_id,
		job.connector_type,
		job.request,
	);
	const { output, costUsd } = await provider.generate(
		vendorParams(job.connector_type, job.request),
	);
	return { kind: "completed", result: output, costUsd };
}

async function callVideoProvider(job: JobRow): Promise<ProviderReply> {
	const provider = await providerForPick(job.user_id, "video", job.request);
	const params = vendorParams("video", job.request) as VideoRequest;
	const providerJobId = z.string().optional().parse(job.metadata.providerJobId);
	if (!providerJobId) {
		return {
			kind: "pending",
			metadata: { providerJobId: await provider.submit(params) },
		};
	}

	const upstream = await provider.poll(providerJobId, params);
	switch (upstream.kind) {
		case "ready":
			return {
				kind: "completed",
				result: upstream.asset,
				costUsd: upstream.costUsd,
			};
		case "failed":
			throw new Error("Video generation failed");
		case "pending":
			return { kind: "pending", metadata: { providerJobId } };
	}
}

/** One delivery of a queued job; a pending one asks to be redelivered until it completes or outlives the deadline. */
export async function processQueuedJob(
	jobId: string,
): Promise<Redelivery | null> {
	const loaded = await loadJobForProcessing(jobId);
	if (!loaded) {
		logger.error({ jobId }, "Dropped a queue message for an unknown job");
		return null;
	}
	const job = await failIfExpired(loaded);
	if (isTerminal(job.status)) return null;

	if (job.status === "processing" || !(await claimJob(jobId))) {
		throw new Error(`Job ${jobId} is held by another delivery`);
	}

	const { priceUsd } = familyFor(job.request.provider);

	let reply;
	try {
		reply = await callProvider(job);
	} catch (error) {
		logger.error(error, `Job ${jobId} failed`);
		const charged = chargedUsd(error);
		await updateJob(jobId, {
			status: "failed",
			error: errorMessage(error),
			cost_usd: charged === undefined ? undefined : priceUsd(charged),
		});
		throw error;
	}

	if (reply.kind === "completed") {
		await updateJob(jobId, {
			status: "completed",
			result: reply.result,
			cost_usd: priceUsd(reply.costUsd),
		});
		return null;
	}

	await updateJob(jobId, { status: "pending", metadata: reply.metadata });
	return { delaySeconds: PENDING_RETRY_SECONDS };
}
