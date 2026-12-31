import type { AssetBundle } from "@/lib/api/asset-bundle";
import { HttpTTSGateway } from "@/lib/gateway/http";
import { readTimestamps } from "@/lib/providers/timestamps-file";
import { BaseAssetConnector } from "../asset-base";
import type {
	ResolvedConnectorConfig,
	TTSGenerateParams,
	TTSResult,
} from "../types";

export class HttpTTSConnector extends BaseAssetConnector<
	TTSGenerateParams,
	TTSResult
> {
	readonly type = "speech" as const;
	readonly assetKey = "audio" as const;

	constructor(config: ResolvedConnectorConfig) {
		super(new HttpTTSGateway(config), config);
	}

	/** Speech carries the word timings the karaoke captions are drawn from. */
	async resolveBundle(bundle: AssetBundle): Promise<TTSResult> {
		const words = await readTimestamps(bundle);
		return {
			...(await super.resolveBundle(bundle)),
			textTimestamps: words,
			originalTextTimestamps: words,
		};
	}
}
