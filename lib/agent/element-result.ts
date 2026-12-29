import compact from "lodash/compact";
import { z } from "zod";
import { referenceUrls } from "@/lib/canvas/assets";
import { getTrimEnd } from "@/lib/canvas/element-attributes";
import { isGeneratable, type CanvasElement } from "@/lib/canvas/types";
import { ASSET_URL_FIELDS } from "@/lib/connectors/asset-url";
import { type AssetResult, CaptionSchema } from "@/lib/connectors/types";
import { captureFrames } from "@/lib/connectors/video/capture-frames";
import { FRAME_KEYS, FRAMES } from "@/lib/connectors/video/start-frame";
import {
	versionOf,
	type ElementGeneration,
} from "@/lib/generation/element-generation";
import { elementState, type ElementState } from "./element-state";

/** `at` is seconds into the video a frame sits; a still has none. */
const ImageSchema = z.object({ url: z.string(), at: z.number().optional() });

export const ResultViewSchema = z.object({
	durationSec: z.number(),
	images: z.array(ImageSchema),
	words: z.array(CaptionSchema),
});

export type ResultView = z.infer<typeof ResultViewSchema>;

export type ElementResult =
	| { ok: true; view: ResultView }
	| { ok: false; reason: string };

const NO_RESULT: Record<ElementState["state"], string> = {
	ungenerated: "has not been generated yet",
	queued: "is waiting to generate",
	generating: "is still generating",
	failed: "failed to generate",
	generated: "generated an empty result",
	stale: "generated an empty result",
	uploaded: "has an empty upload",
};

const holdsMedia = (result: AssetResult) =>
	ASSET_URL_FIELDS.some((field) => result[field]);

/** Browser only for a video, whose frames are decoded and hosted for the model to fetch. */
async function resultImages(
	result: AssetResult,
	endSec?: number,
): Promise<ResultView["images"]> {
	if (result.imageUrl) return [{ url: result.imageUrl }];
	if (!result.videoUrl) return [];
	const urls = await captureFrames(result.videoUrl, FRAME_KEYS, endSec);
	const lastSec = Math.min(endSec ?? Infinity, result.durationSec);
	return FRAME_KEYS.map((key, index) => ({
		url: urls[index],
		at: FRAMES[key].at * lastSec,
	}));
}

/** Browser only. What a stored result shows the model: its images up to `endSec`, length and words. */
export const resultView = async (
	result: AssetResult,
	endSec?: number,
): Promise<ResultView> => ({
	durationSec: result.durationSec,
	images: await resultImages(result, endSec),
	words: result.textTimestamps ?? [],
});

export async function elementResult(
	element: CanvasElement,
	generation: ElementGeneration,
): Promise<ElementResult> {
	if (element.type === "asset_references") {
		const urls = referenceUrls([element]);
		return urls.length > 0
			? {
					ok: true,
					view: {
						durationSec: 0,
						images: urls.map((url) => ({ url })),
						words: [],
					},
				}
			: { ok: false, reason: "has no reference images uploaded" };
	}
	if (!isGeneratable(element))
		return {
			ok: false,
			reason: `is of type ${element.type}, which generates nothing`,
		};
	const result = versionOf(generation)?.result;
	if (!result || !holdsMedia(result)) {
		const { state, detail } = elementState(element.id, generation, null);
		return {
			ok: false,
			reason: compact([NO_RESULT[state], detail]).join(": "),
		};
	}
	return { ok: true, view: await resultView(result, getTrimEnd(element)) };
}
