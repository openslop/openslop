import { z } from "zod";
import {
	optionalResolution,
	optionalVideoDuration,
} from "@/lib/api/request-schema-fields";
import { modelEntry, videoUsd } from "@/lib/connectors/models";
import { priceUsd } from "@/lib/connectors/provider-catalog";
import type {
	AssetConnectorType,
	ModelEntries,
	ModelRef,
} from "@/lib/connectors/types";
import type { GenerationNode } from "./graph";
import type { NodeInputs } from "./inputs";

const ClipSchema = z.object({
	...optionalResolution,
	...optionalVideoDuration,
});

const VENDOR_ESTIMATES: {
	[T in AssetConnectorType]: (
		entry: ModelEntries[T],
		inputs: NodeInputs,
	) => number | undefined;
} = {
	image: ({ usdPerImage }) => usdPerImage,
	video: (entry, { attributes }) =>
		videoUsd(entry, ClipSchema.parse(attributes)),
	speech: ({ usdPerCharacter }, { prompt }) => prompt.length * usdPerCharacter,
	sound: ({ usdPerRun }) => usdPerRun,
	// The model picks a song's length from its prompt.
	music: () => undefined,
	// Priced by the length of audio a run may still be making.
	captions: () => undefined,
};

const vendorEstimate = <T extends AssetConnectorType>(
	type: T,
	model: ModelRef,
	inputs: NodeInputs,
) => VENDOR_ESTIMATES[type](modelEntry(type, model), inputs);

export function estimateUsd(node: GenerationNode): number | undefined {
	// Finding a voice makes no job, though it runs on a speech model.
	if ("elementType" in node && node.elementType === "asset_voice") return 0;
	const { connectorType, model } = node.request;
	const usd = vendorEstimate(connectorType, model, node.inputs);
	return usd === undefined ? undefined : priceUsd(model.provider, usd);
}
