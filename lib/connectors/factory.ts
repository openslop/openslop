import pick from "lodash/pick";
import { HttpImageConnector } from "./image/connector";
import { HttpMusicConnector } from "./music/connector";
import { HttpSFXConnector } from "./sfx/connector";
import { HttpSTTConnector } from "./stt/connector";
import { HttpTTSConnector } from "./tts/connector";
import { HttpVideoConnector } from "./video/connector";
import {
	MODEL_REF_KEYS,
	type AssetConnectorType,
	type ConnectorConfig,
	type ConnectorConstructor,
	type ModelRef,
} from "./types";

/** One connector class per type, whatever provider serves it. */
const CONNECTORS = {
	music: HttpMusicConnector,
	sound: HttpSFXConnector,
	image: HttpImageConnector,
	speech: HttpTTSConnector,
	video: HttpVideoConnector,
	captions: HttpSTTConnector,
} satisfies Record<AssetConnectorType, ConnectorConstructor>;

type ConnectorInstance<T extends AssetConnectorType> = InstanceType<
	(typeof CONNECTORS)[T]
>;

export function createConnector<T extends AssetConnectorType>(
	type: T,
	model: ModelRef,
	projectId: string,
	{ Connector = CONNECTORS[type], plugins }: ConnectorConfig = {},
): ConnectorInstance<T> {
	return new Connector({
		model: pick(model, MODEL_REF_KEYS),
		projectId,
		plugins,
	}) as ConnectorInstance<T>;
}
