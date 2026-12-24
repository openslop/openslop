import pick from "lodash/pick";
import { HttpImageConnector } from "./image/connector";
import { HttpMusicConnector } from "./music/connector";
import { HttpSFXConnector } from "./sfx/connector";
import { HttpSTTConnector } from "./stt/connector";
import { HttpTTSConnector } from "./tts/connector";
import { HttpVideoConnector } from "./video/connector";
import type { AttributeSchema } from "./attributes/schema";
import {
	MODEL_REF_KEYS,
	type AssetConnectorType,
	type ConnectorConfig,
	type ConnectorConstructor,
	type ModelRef,
	type TTSConnector,
} from "./types";

type ConnectorTypeMap = {
	music: HttpMusicConnector;
	sound: HttpSFXConnector;
	image: HttpImageConnector;
	speech: TTSConnector;
	video: HttpVideoConnector;
	captions: HttpSTTConnector;
};

/** One connector class per type, whatever provider serves it. */
const CONNECTORS: Record<AssetConnectorType, ConnectorConstructor> = {
	music: HttpMusicConnector,
	sound: HttpSFXConnector,
	image: HttpImageConnector,
	speech: HttpTTSConnector,
	video: HttpVideoConnector,
	captions: HttpSTTConnector,
};

export function createConnector<T extends AssetConnectorType>(
	type: T,
	model: ModelRef,
	projectId: string,
	{ Connector = CONNECTORS[type], plugins }: ConnectorConfig = {},
): ConnectorTypeMap[T] {
	return new Connector({
		model: pick(model, MODEL_REF_KEYS),
		projectId,
		plugins,
	}) as ConnectorTypeMap[T];
}

export function resolveAttributeSchema(
	type: AssetConnectorType,
	model: ModelRef,
): AttributeSchema {
	return CONNECTORS[type].attributesFor(model);
}
