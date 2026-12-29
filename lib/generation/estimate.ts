import { z } from "zod";
import {
	optionalResolution,
	optionalVideoDuration,
} from "@/lib/api/request-schema-fields";
import { nodeReferenceImages } from "@/lib/connectors/image/plugins/reference-images";
import { nodeCharacterImages } from "@/lib/connectors/plugins/character-assets";
import { modelEntry, videoUsd } from "@/lib/connectors/models";
import { priceUsd } from "@/lib/connectors/provider-catalog";
import type {
	AssetConnectorType,
	ModelEntries,
	ModelRef,
} from "@/lib/connectors/types";
import type { GenerationNode } from "./graph";

const ClipSchema = z.object({
	...optionalResolution,
	...optionalVideoDuration,
});

const referenceImageCount = (node: GenerationNode) =>
	nodeReferenceImages(node.inputs).length + nodeCharacterImages(node).length;

const VENDOR_ESTIMATES: {
	[T in AssetConnectorType]: (
		entry: ModelEntries[T],
		node: GenerationNode,
	) => number | undefined;
} = {
	image: ({ usdPerImage, usdPerReferenceImage = 0 }, node) =>
		usdPerImage + usdPerReferenceImage * referenceImageCount(node),
	video: (entry, { inputs }) =>
		videoUsd(entry, ClipSchema.parse(inputs.attributes)),
	speech: ({ usdPerCharacter }, { inputs }) =>
		inputs.prompt.length * usdPerCharacter,
	sound: ({ usdPerRun }) => usdPerRun,
	// Unset where the model picks a song's length from its prompt.
	music: ({ usdPerRun }) => usdPerRun,
	// Priced by the length of audio a run may still be making.
	captions: () => undefined,
};

const vendorEstimate = <T extends AssetConnectorType>(
	type: T,
	model: ModelRef,
	node: GenerationNode,
) => VENDOR_ESTIMATES[type](modelEntry(type, model), node);

export function estimateUsd(node: GenerationNode): number | undefined {
	// Finding a voice makes no job, though it runs on a speech model.
	if ("elementType" in node && node.elementType === "asset_voice") return 0;
	const { connectorType, model } = node.request;
	const usd = vendorEstimate(connectorType, model, node);
	return usd === undefined ? undefined : priceUsd(model.provider, usd);
}
