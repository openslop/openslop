import { HttpImageConnector } from "./image/connector";
import { HttpMusicConnector } from "./music/connector";
import { HttpSFXConnector } from "./sfx/connector";
import { HttpSTTConnector } from "./stt/connector";
import { HttpTTSConnector } from "./tts/connector";
import { HttpVideoConnector } from "./video/connector";
import { HttpVoiceConnector } from "./voice/connector";
import type { AttributeSchema } from "./attributes/schema";
import type {
	ConnectorConfig,
	AssetConnectorType,
	ModelRef,
	ProviderConstructor,
	TTSConnector,
} from "./types";

type ConnectorTypeMap = {
	music: HttpMusicConnector;
	sfx: HttpSFXConnector;
	image: HttpImageConnector;
	tts: TTSConnector;
	video: HttpVideoConnector;
	voice: HttpVoiceConnector;
	stt: HttpSTTConnector;
};

/**
 * The connector serving each type. One class covers every provider of that
 * type: a generation reaches the same routes either way, and which family it
 * posts to follows from the provider the config carries.
 */
const CONNECTORS: Record<AssetConnectorType, ProviderConstructor> = {
	music: HttpMusicConnector,
	sfx: HttpSFXConnector,
	image: HttpImageConnector,
	tts: HttpTTSConnector,
	video: HttpVideoConnector,
	voice: HttpVoiceConnector,
	stt: HttpSTTConnector,
};

export function createConnector<T extends AssetConnectorType>(
	type: T,
	model: ModelRef,
	projectId: string,
	config: ConnectorConfig = {},
): ConnectorTypeMap[T] {
	return new CONNECTORS[type]({
		...config,
		model: { provider: model.provider, model: model.model },
		projectId,
	}) as ConnectorTypeMap[T];
}

export function resolveAttributeSchema(
	type: AssetConnectorType,
	model: ModelRef,
): AttributeSchema {
	return CONNECTORS[type].attributesFor(model);
}
