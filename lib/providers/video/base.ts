import type { BundleResponse } from "@/lib/api/asset-bundle";
import { BundleStore, EmptyRemoteFileError } from "@/lib/api/bundle-store";
import type { VendorParams } from "@/lib/connectors/models";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import type { VideoGenerateParams } from "@/lib/connectors/types";
import { ChargedError, type ProviderContract } from "../base";

export type VideoRequest = VendorParams<VideoGenerateParams>;

type NoVideo = { kind: "pending" } | { kind: "failed" };

/** What the vendor reports for a job. A completed one should carry its video. */
export type VideoJob =
	| NoVideo
	| { kind: "completed"; url?: string; costUsd?: number; durationSec?: number };

export type VideoProviderResponse = BundleResponse & {
	metadata: { jobId: string; durationSec: number };
};

/** A provider that is still working has no asset to hand back yet. */
export type VideoPoll =
	| NoVideo
	| { kind: "ready"; asset: VideoProviderResponse; costUsd: number };

export interface VideoProvider extends ProviderContract {
	/** Resolves to the vendor's id for the job, which `poll` takes. */
	submit(request: VideoRequest): Promise<string>;
	poll(jobId: string, request: VideoRequest): Promise<VideoPoll>;
}

export abstract class BaseVideoProvider implements VideoProvider {
	protected abstract readonly blobConfig: { type: string; provider: string };

	abstract validate(): Promise<ValidationResult>;

	abstract submit(request: VideoRequest): Promise<string>;

	protected abstract _poll(
		jobId: string,
		request: VideoRequest,
	): Promise<VideoJob>;

	async poll(jobId: string, request: VideoRequest): Promise<VideoPoll> {
		const job = await this._poll(jobId, request);
		if (job.kind !== "completed") return job;
		if (!job.url) throw new Error("Video job completed without a video");
		const metadata = {
			jobId,
			durationSec: job.durationSec ?? request.duration ?? DEFAULT_DURATION_SEC,
		};
		const costUsd = job.costUsd ?? 0;
		try {
			const bundle = await BundleStore.upload(
				this.blobConfig.type,
				this.blobConfig.provider,
				[
					{
						key: "video",
						filename: "output.mp4",
						contentType: "video/mp4",
						url: job.url,
					},
				],
				metadata,
			);
			return { kind: "ready", asset: { ...bundle, metadata }, costUsd };
		} catch (error) {
			if (error instanceof EmptyRemoteFileError) return { kind: "pending" };
			throw new ChargedError(costUsd, error);
		}
	}
}
