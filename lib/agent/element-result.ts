import compact from "lodash/compact";
import { z } from "zod";
import { referenceUrls } from "@/lib/canvas/assets";
import { getTrimEnd, getTrimStart } from "@/lib/canvas/element-attributes";
import { isGeneratable, type CanvasElement } from "@/lib/canvas/types";
import { ASSET_URL_FIELDS } from "@/lib/connectors/asset-url";
import { type AssetResult, CaptionSchema } from "@/lib/connectors/types";
import {
	captureFrames,
	decodeFrames,
	toJpeg,
} from "@/lib/connectors/video/capture-frames";
import { START_FRAME } from "@/lib/connectors/video/start-frame";
import { seconds } from "@/lib/format";
import {
	versionOf,
	type ElementGeneration,
} from "@/lib/generation/element-generation";
import { uploadFile } from "@/lib/upload/upload-file";
import { contactSheets } from "./contact-sheets";
import { elementState, type ElementState } from "./element-state";

const ImageSchema = z.object({ url: z.string() });

const FrameSchema = z.object({ atSec: z.number(), url: z.string() });

const VideoViewSchema = z.union([
	z.object({
		contactSheets: z.array(ImageSchema),
		lastFrameUrl: z.string(),
	}),
	z.object({
		frames: z.array(FrameSchema),
	}),
]);

export type VideoView = z.infer<typeof VideoViewSchema>;

export const ResultViewSchema = z.object({
	durationSec: z.number(),
	images: z.array(ImageSchema),
	video: VideoViewSchema.optional(),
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

async function framesAt(videoUrl: string, at: readonly number[]) {
	const frames = await decodeFrames(videoUrl, (lengthSec) => {
		const outside = at.find((atSec) => atSec < 0 || atSec >= lengthSec);
		if (outside !== undefined)
			throw new Error(
				`${seconds(outside)} is outside the video (${seconds(lengthSec)} long).`,
			);
		return [...at];
	});
	return Promise.all(
		frames.map(async ({ atSec, canvas }) => {
			const jpeg = await toJpeg(canvas);
			const file = new File([jpeg], `frame-${atSec}.jpg`, { type: jpeg.type });
			return { atSec, url: await uploadFile("image", file) };
		}),
	);
}

/** Browser only for a video, whose frames are decoded and hosted for the model to fetch. */
async function resultPictures(
	{ imageUrl, videoUrl }: AssetResult,
	startSec: number,
	endSec?: number,
	at?: readonly number[],
): Promise<Pick<ResultView, "images" | "video">> {
	if (imageUrl) return { images: [{ url: imageUrl }] };
	if (!videoUrl) return { images: [] };
	if (at?.length)
		return { images: [], video: { frames: await framesAt(videoUrl, at) } };
	const [sheets, [lastFrameUrl]] = await Promise.all([
		contactSheets(videoUrl, startSec, endSec),
		captureFrames(videoUrl, [START_FRAME], endSec),
	]);
	return { images: [], video: { contactSheets: sheets, lastFrameUrl } };
}

/** Browser only. */
export const resultView = async (
	result: AssetResult,
	startSec = 0,
	endSec?: number,
	at?: readonly number[],
): Promise<ResultView> => ({
	durationSec: result.durationSec,
	...(await resultPictures(result, startSec, endSec, at)),
	words: result.textTimestamps ?? [],
});

export async function elementResult(
	element: CanvasElement,
	generation: ElementGeneration,
	at?: readonly number[],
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
	return {
		ok: true,
		view: await resultView(
			result,
			getTrimStart(element),
			getTrimEnd(element),
			at,
		),
	};
}
