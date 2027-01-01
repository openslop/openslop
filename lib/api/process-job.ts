import { z } from "zod";
import { vendorParams, type VendorParams } from "@/lib/connectors/models";
import { priceUsd } from "@/lib/connectors/provider-catalog";
import type { AssetConnectorType, ModelRef } from "@/lib/connectors/types";
import { errorMessage } from "@/lib/errors";
import { isTerminal } from "@/lib/gateway/base";
import { chargedUsd, type AssetProvider } from "@/lib/providers/base";
import type { VideoRequest } from "@/lib/providers/video/base";
import type { BundleResponse } from "./asset-bundle";
import { failIfExpired } from "./job-deadline";
import { claimJob, loadJobForProcessing, updateJob, type JobRow } from "./jobs";
import { logger } from "./logger";
import { providerForPick } from "./route-families";

const PENDING_RETRY_SECONDS = 5;

export type Redelivery = { delaySeconds: number };

const VideoJobMetadataSchema = z.object({
	providerJobId: z.string().optional(),
});

type ProviderReply =
	| { kind: "completed"; result: BundleResponse; costUsd: number }
	| { kind: "pending"; metadata: { providerJobId: string } };

// The route validated each request for its type, so each vendor call takes it as its own params.
type CallProvider = (job: JobRow) => Promise<ProviderReply>;

const generate =
	(type: Exclude<AssetConnectorType, "video">): CallProvider =>
	async (job) => {
		const provider: AssetProvider<VendorParams<ModelRef>> =
			await providerForPick(job.user_id, type, job.request);
		const { output, costUsd } = await provider.generate(
			vendorParams(type, job.request),
		);
		return { kind: "completed", result: output, costUsd };
	};

const submitOrPollVideo: CallProvider = async (job) => {
	const provider = await providerForPick(job.user_id, "video", job.request);
	const params = vendorParams("video", job.request) as VideoRequest;
	const { providerJobId } = VideoJobMetadataSchema.parse(job.metadata);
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
};

const CALL_PROVIDER: Record<AssetConnectorType, CallProvider> = {
	image: generate("image"),
	music: generate("music"),
	sound: generate("sound"),
	captions: generate("captions"),
	speech: generate("speech"),
	video: submitOrPollVideo,
};

async function failJob(job: JobRow, error: unknown): Promise<never> {
	logger.error(error, `Job ${job.id} failed`);
	const charged = chargedUsd(error);
	await updateJob(job.id, {
		status: "failed",
		error: errorMessage(error),
		cost_usd:
			charged === undefined
				? undefined
				: priceUsd(job.request.provider, charged),
	});
	throw error;
}

async function recordReply(
	job: JobRow,
	reply: ProviderReply,
): Promise<Redelivery | null> {
	switch (reply.kind) {
		case "completed":
			await updateJob(job.id, {
				status: "completed",
				result: reply.result,
				cost_usd: priceUsd(job.request.provider, reply.costUsd),
			});
			return null;
		case "pending":
			await updateJob(job.id, { status: "pending", metadata: reply.metadata });
			return { delaySeconds: PENDING_RETRY_SECONDS };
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

	const reply = await CALL_PROVIDER[job.connector_type](job).catch(
		(error: unknown) => failJob(job, error),
	);
	return recordReply(job, reply);
}
