import type { ImageGenerateParams } from "@/lib/connectors/types";
import type { BundleFile } from "@/lib/api/bundle-store";
import {
	IMAGE_MIME_TYPES,
	type ImageFormat,
} from "@/lib/connectors/image/enums";
import type { IOutputFormat } from "@runware/sdk-js";
import { imageFormats } from "@/lib/connectors/image/models";
import { BaseProvider, type RawResult } from "../base";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import { pictured } from "@/lib/connectors/characters";
import { validateRunwareKey, withRunware } from "../runware";
import { renderSize, type VendorParams } from "@/lib/connectors/models";
import { RUNWARE_IMAGE_MODELS } from "@/lib/connectors/image/runware/models";
import {
	DEFAULT_ASPECT_RATIO,
	type Dimensions,
} from "@/lib/project/aspect-ratio";
import type { ImageProvider } from "../types";

type RawImageResult = { data: string; format: ImageFormat } & RawResult;

/** The SDK types leave out SVG and GIF, which the API takes for the models that list them. */
const RUNWARE_FORMATS: Record<ImageFormat, IOutputFormat> = {
	jpg: "JPG",
	png: "PNG",
	webp: "WEBP",
	svg: "SVG" as IOutputFormat,
	gif: "GIF" as IOutputFormat,
};

const GIF_MAX_SIDE = 960;
const SIZE_STEP = 16;

/** Runware takes GIF frames at most 960px a side, in steps of 16. */
function fitGif({ width, height }: Dimensions): Dimensions {
	const scale = Math.min(1, GIF_MAX_SIDE / Math.max(width, height));
	const fit = (side: number) =>
		Math.floor((side * scale) / SIZE_STEP) * SIZE_STEP;
	return { width: fit(width), height: fit(height) };
}

const imageRef = (seat: number) => `Image ${seat}`;

const runwareModel = (model: string) =>
	Object.values(RUNWARE_IMAGE_MODELS).find(({ id }) => id === model);

export class RunwareImage
	extends BaseProvider<VendorParams<ImageGenerateParams>, RawImageResult>
	implements ImageProvider
{
	protected readonly blobConfig = { type: "image", provider: "runware" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateRunwareKey(this.apiKey);
	}

	protected toFiles(result: RawImageResult): BundleFile[] {
		return [
			{
				key: "image",
				filename: `output.${result.format}`,
				data: Buffer.from(result.data, "base64"),
				contentType: IMAGE_MIME_TYPES[result.format],
			},
		];
	}

	protected async _generate(params: VendorParams<ImageGenerateParams>) {
		const entry = runwareModel(params.model);
		if (!entry) throw new Error(`Runware has no image model "${params.model}"`);
		const format = params.format ?? imageFormats(entry)[0];
		const { width, height } = renderSize(
			entry,
			DEFAULT_ASPECT_RATIO,
			params.resolution,
		);
		const size = {
			width: params.width ?? width,
			height: params.height ?? height,
		};
		const cast = pictured(params.characterAssets ?? []);
		const referenceImages = [
			...cast.map(({ avatarUrl }) => avatarUrl),
			...(params.referenceImages ?? []),
		];
		return withRunware(this.apiKey, async (runware) => {
			const results = await runware.imageInference({
				positivePrompt: renderPrompt(params.prompt, seats(cast, imageRef)),
				model: params.model,
				...(format === "gif" ? fitGif(size) : size),
				outputType: "base64Data",
				outputFormat: RUNWARE_FORMATS[format],
				numberResults: 1,
				includeCost: true,
				...(referenceImages.length > 0 && { inputs: { referenceImages } }),
			});

			const image = results?.[0];
			if (!image?.imageBase64Data) throw new Error("No image data returned");
			if (image.cost === undefined) throw new Error("No image cost returned");

			return { data: image.imageBase64Data, format, costUsd: image.cost };
		});
	}
}
