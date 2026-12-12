import compact from "lodash/compact";
import type { AssetBundle } from "@/lib/api/asset-bundle";
import type { ResultKind } from "@/lib/canvas/types";
import type { AssetResult } from "./types";

const RESULT_KIND_URL_FIELD = {
	image: "imageUrl",
	audio: "audioUrl",
	video: "videoUrl",
} as const satisfies Record<ResultKind, keyof AssetResult>;

export const ASSET_URL_FIELDS = Object.values(RESULT_KIND_URL_FIELD);

const IDENTITY_FIELDS = [...ASSET_URL_FIELDS, "voiceId"] as const;

export const resultIdentity = (result: AssetResult): string =>
	compact(IDENTITY_FIELDS.map((field) => result[field])).join("|");

export function assetUrlField(kind: ResultKind) {
	return RESULT_KIND_URL_FIELD[kind];
}

export function getPrimaryUrl(
	result: AssetResult | null | undefined,
	kind: ResultKind,
): string | undefined {
	return result?.[assetUrlField(kind)];
}

/** A result that is its bundle's one media file. */
export const bundledResult = (
	kind: ResultKind,
	bundle: AssetBundle,
): AssetResult => ({
	[assetUrlField(kind)]: bundle.resolve(kind),
	durationSec: bundle.durationSec,
});
