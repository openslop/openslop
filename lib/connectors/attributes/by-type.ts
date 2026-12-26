import { imageAttributesFor } from "../image/attributes";
import { musicAttributesFor } from "../music/attributes";
import { soundAttributesFor } from "../sfx/attributes";
import { TTS_ATTRIBUTES } from "../tts/attributes";
import type { AssetConnectorType, ModelRef } from "../types";
import { videoAttributesFor } from "../video/attributes";
import { AttributeSchema } from "./schema";

const ATTRIBUTES: Record<
	AssetConnectorType,
	(model: ModelRef) => AttributeSchema
> = {
	music: musicAttributesFor,
	sound: soundAttributesFor,
	image: imageAttributesFor,
	speech: () => TTS_ATTRIBUTES,
	video: videoAttributesFor,
	captions: () => AttributeSchema.from([]),
};

export function resolveAttributeSchema(
	type: AssetConnectorType,
	model: ModelRef,
): AttributeSchema {
	return ATTRIBUTES[type](model);
}
