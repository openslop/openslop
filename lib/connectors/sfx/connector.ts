import { HttpAssetGateway } from "@/lib/gateway/http";
import { BaseAssetConnector } from "../asset-base";
import type {
	AssetResult,
	ResolvedConnectorConfig,
	SFXGenerateParams,
} from "../types";

export class HttpSFXConnector extends BaseAssetConnector<
	SFXGenerateParams,
	AssetResult
> {
	readonly type = "sound" as const;
	readonly assetKey = "audio" as const;

	constructor(config: ResolvedConnectorConfig) {
		super(new HttpAssetGateway(config, "sound"), config);
	}
}
