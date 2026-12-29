import type { BundleResponse } from "@/lib/api/asset-bundle";
import { apiFetch, apiJson } from "@/lib/clients/http";
import { awaitCompletion } from "@/lib/clients/poll";
import {
	VoicePreviewResponseSchema,
	VoiceSearchResponseSchema,
	type HostedVoicePreview,
	type ResolvedConnectorConfig,
	type TTSGenerateParams,
	type VoiceInfo,
	type VoiceSearchParams,
} from "@/lib/connectors/types";
import type { JobElement } from "@/lib/generation/inputs";
import {
	AssetGateway,
	isTerminal,
	JOB_CANCELLED,
	JobPollSchema,
	JobSubmissionSchema,
	type JobPoll,
	type JobSubmission,
} from "./base";
import { apiPrefixFor } from "./prefix";

function cancelOnAbort(jobId: string, signal: AbortSignal) {
	const cancel = () => {
		if (signal.reason === JOB_CANCELLED)
			void apiFetch(`/api/jobs/${jobId}`, { method: "DELETE" });
	};
	if (signal.aborted) cancel();
	else signal.addEventListener("abort", cancel, { once: true });
}

const pollJob = (jobId: string, signal?: AbortSignal): Promise<JobPoll> =>
	apiJson(`/api/jobs/${jobId}`, JobPollSchema, { signal });

/** Polls until the job settles: what it made, or its failure thrown. */
export async function awaitOutput(
	jobId: string,
	signal?: AbortSignal,
	poll: AssetGateway<unknown>["poll"] = pollJob,
): Promise<{ bundle: BundleResponse; costUsd: number | null }> {
	if (signal) cancelOnAbort(jobId, signal);
	const settled = await awaitCompletion(
		() => poll(jobId, signal),
		(job) => isTerminal(job.status),
	);
	if (settled.status === "failed")
		throw new Error(settled.error ?? "Generation failed");
	if (!settled.result) throw new Error("Generation completed without a result");
	return { bundle: settled.result, costUsd: settled.costUsd };
}

/**
 * A generation reached through one of our own API prefixes: `/api/v1` serves
 * the models OpenSlop hosts, and the third-party prefix serves the ones a user
 * brings a key for. Every route under a prefix speaks the same protocol, so
 * which one to post to is the model's provider's decision, not a subclass's.
 */
export class HttpAssetGateway<TParams> implements AssetGateway<TParams> {
	protected readonly route: string;

	constructor(
		protected readonly config: ResolvedConnectorConfig,
		path: string,
	) {
		this.route = `${apiPrefixFor(config.model.provider)}/${path}`;
	}

	async generate(
		params: TParams,
		element?: JobElement,
	): Promise<JobSubmission> {
		return apiJson(this.route, JobSubmissionSchema, {
			method: "POST",
			body: { ...params, projectId: this.config.projectId, element },
		});
	}

	poll = pollJob;
}

export class HttpTTSGateway extends HttpAssetGateway<TTSGenerateParams> {
	constructor(config: ResolvedConnectorConfig) {
		super(config, "speech");
	}

	/** A voice search names its model like a generation does, so the route knows whose key to read. */
	async searchVoices(params: VoiceSearchParams): Promise<VoiceInfo[]> {
		const { voices } = await apiJson(
			`${this.route}/voices`,
			VoiceSearchResponseSchema,
			{ params: { ...params, ...this.config.model } },
		);
		return voices;
	}

	async voicePreview(voiceId: string): Promise<HostedVoicePreview> {
		const { preview } = await apiJson(
			`${this.route}/voices/preview`,
			VoicePreviewResponseSchema,
			{ params: { voiceId, ...this.config.model } },
		);
		return preview;
	}
}
