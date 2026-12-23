import { z } from "zod";
import {
	optionalResolution,
	optionalVideoDuration,
} from "@/lib/api/request-schema-fields";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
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
	video: (entry, { attributes }) => {
		const { duration = DEFAULT_DURATION_SEC, resolution } =
			ClipSchema.parse(attributes);
		return videoUsd(entry, duration, resolution);
	},
	tts: ({ usdPerCharacter }, { prompt }) => prompt.length * usdPerCharacter,
	sfx: ({ usdPerRun }) => usdPerRun,
	voice: () => 0,
	// The model picks a song's length from its prompt.
	music: () => undefined,
	// Priced by the length of audio a run may still be making.
	stt: () => undefined,
};

const vendorEstimate = <T extends AssetConnectorType>(
	type: T,
	model: ModelRef,
	inputs: NodeInputs,
) => VENDOR_ESTIMATES[type](modelEntry(type, model), inputs);

/** About what a node's run will cost the user, before it runs; undefined when only the run itself can tell. */
export function estimateUsd({
	request: { connectorType, model },
	inputs,
}: GenerationNode): number | undefined {
	const usd = vendorEstimate(connectorType, model, inputs);
	return usd === undefined ? undefined : priceUsd(model.provider, usd);
}
