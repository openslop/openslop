import { HttpAssetGateway } from "@/lib/gateway/http";
import { BaseAssetConnector } from "../asset-base";
import type {
	AssetResult,
	ResolvedConnectorConfig,
	VideoGenerateParams,
} from "../types";

export class HttpVideoConnector extends BaseAssetConnector<
	VideoGenerateParams,
	AssetResult
> {
	readonly type = "video" as const;
	readonly assetKey = "video" as const;

	constructor(config: ResolvedConnectorConfig) {
		super(new HttpAssetGateway(config, "video"), config);
	}
}
