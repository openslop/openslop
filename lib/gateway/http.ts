import { apiJson } from "@/lib/clients/http";
import type { ResolvedConnectorConfig } from "@/lib/connectors/types";
import {
	AssetGateway,
	JobPollSchema,
	JobSubmissionSchema,
	type JobPoll,
	type JobSubmission,
} from "./base";
import { apiPrefixFor } from "./prefix";

/**
 * A generation reached through one of our own API prefixes: `/api/v1` serves
 * the models OpenSlop hosts, and the third-party prefix serves the ones a user
 * brings a key for. Every route under a prefix speaks the same protocol, so
 * which one to post to is the model's provider's decision, not a subclass's.
 */
export class HttpAssetGateway<TParams> implements AssetGateway<TParams> {
	private readonly route: string;

	constructor(
		private readonly config: ResolvedConnectorConfig,
		path: string,
	) {
		this.route = `${apiPrefixFor(config.model.provider)}/${path}`;
	}

	async generate(params: TParams): Promise<JobSubmission> {
		return apiJson(this.route, JobSubmissionSchema, {
			method: "POST",
			body: { ...params, projectId: this.config.projectId },
		});
	}

	async poll(jobId: string, signal?: AbortSignal): Promise<JobPoll> {
		return apiJson(`/api/jobs/${jobId}`, JobPollSchema, { signal });
	}
}
