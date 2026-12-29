import { HttpAssetGateway } from "@/lib/gateway/http";
import { BaseAssetConnector } from "../asset-base";
import type {
	AssetResult,
	ImageGenerateParams,
	ResolvedConnectorConfig,
} from "../types";

export class HttpImageConnector extends BaseAssetConnector<
	ImageGenerateParams,
	AssetResult
> {
	readonly type = "image" as const;
	readonly assetKey = "image" as const;

	constructor(config: ResolvedConnectorConfig) {
		super(new HttpAssetGateway(config, "image"), config);
	}
}
