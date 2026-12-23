import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { modelEntry } from "@/lib/connectors/models";
import { priceUsd } from "@/lib/connectors/provider-catalog";
import type { AssetConnectorType, ModelEntries } from "@/lib/connectors/types";
import type { GenerationNode } from "./graph";
import type { NodeInputs } from "./inputs";

type VendorEstimate<T extends AssetConnectorType> = (
	entry: ModelEntries[T],
	inputs: NodeInputs,
) => number | undefined;

function videoUsd(
	{ id, resolutions, usdPerSec }: ModelEntries["video"],
	{ attributes }: NodeInputs,
): number {
	const resolution = attributes.resolution ?? resolutions[0];
	const rate = usdPerSec[resolution as keyof typeof usdPerSec];
	if (rate === undefined)
		throw new Error(`No price for ${id} at ${resolution}`);
	return rate * Number(attributes.duration ?? DEFAULT_DURATION_SEC);
}

const VENDOR_ESTIMATES: { [T in AssetConnectorType]: VendorEstimate<T> } = {
	image: ({ usdPerImage }) => usdPerImage,
	video: videoUsd,
	tts: ({ usdPerCharacter }, { prompt }) => prompt.length * usdPerCharacter,
	sfx: ({ usdPerRun }) => usdPerRun,
	voice: () => 0,
	// The model picks a song's length from its prompt.
	music: () => undefined,
	// Priced by the length of audio a run may still be making.
	stt: () => undefined,
};

function vendorEstimate<T extends AssetConnectorType>(
	type: T,
	entry: ModelEntries[T],
	inputs: NodeInputs,
): number | undefined {
	return VENDOR_ESTIMATES[type](entry, inputs);
}

/** About what a node's run will cost the user, before it runs; undefined when only the run itself can tell. */
export function estimateUsd({
	request,
	inputs,
}: GenerationNode): number | undefined {
	const { connectorType, model } = request;
	const usd = vendorEstimate(
		connectorType,
		modelEntry(connectorType, model),
		inputs,
	);
	return usd === undefined ? undefined : priceUsd(model.provider, usd);
}
