import pick from "lodash/pick";
import { HttpImageConnector } from "./image/connector";
import { HttpMusicConnector } from "./music/connector";
import { HttpSFXConnector } from "./sfx/connector";
import { HttpSTTConnector } from "./stt/connector";
import { HttpTTSConnector } from "./tts/connector";
import { HttpVideoConnector } from "./video/connector";
import type { GenerationRequest } from "@/lib/generation/graph";
import type { AttributeSchema } from "./attributes/schema";
import {
	MODEL_REF_KEYS,
	type AssetConnectorType,
	type AssetResult,
	type Connector,
	type ConnectorConstructor,
	type ConnectorGenerateParams,
	type ModelRef,
	type PluginContext,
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

interface ElementConnector extends Connector {
	generate(
		params: ConnectorGenerateParams,
		ctx?: PluginContext,
	): Promise<AssetResult>;
}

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
): ConnectorTypeMap[T] {
	return new CONNECTORS[type]({
		model: pick(model, MODEL_REF_KEYS),
		projectId,
	}) as ConnectorTypeMap[T];
}

/** The connector an element generates on, with what its type's registry entry adds. */
export function createElementConnector({
	connectorType,
	model,
	projectId,
	config: { Connector = CONNECTORS[connectorType], plugins },
}: GenerationRequest): ElementConnector {
	return new Connector({
		model: pick(model, MODEL_REF_KEYS),
		projectId,
		plugins,
	}) as ElementConnector;
}

export function resolveAttributeSchema(
	type: AssetConnectorType,
	model: ModelRef,
): AttributeSchema {
	return CONNECTORS[type].attributesFor(model);
}
