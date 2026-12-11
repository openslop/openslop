import type { AssetBundle } from "@/lib/api/asset-bundle";
import { HttpAssetGateway } from "@/lib/gateway/http";
import { readTimestamps } from "@/lib/providers/timestamps-file";
import { BaseAssetConnector } from "../asset-base";
import type { AttributeSchema } from "../attributes/schema";
import { TTS_ATTRIBUTES } from "./attributes";
import type {
	ModelRef,
	ResolvedConnectorConfig,
	TTSGenerateParams,
	TTSResult,
} from "../types";

export class HttpTTSConnector extends BaseAssetConnector<
	TTSGenerateParams,
	TTSResult
> {
	readonly type = "tts" as const;
	readonly assetKey = "audio" as const;

	constructor(config: ResolvedConnectorConfig) {
		super(new HttpAssetGateway(config, "tts"), config);
	}

	static attributesFor(_model: ModelRef): AttributeSchema {
		return TTS_ATTRIBUTES;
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
