import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { pictured } from "@/lib/connectors/characters";
import { BYTEPLUS_IMAGE_MODELS } from "@/lib/connectors/image/byteplus/models";
import {
	IMAGE_MIME_TYPES,
	type ImageFormat,
} from "@/lib/connectors/image/enums";
import { imageFormats } from "@/lib/connectors/image/models";
import type { VendorParams } from "@/lib/connectors/models";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import type { ImageGenerateParams } from "@/lib/connectors/types";
import { BaseProvider, type RawResult } from "../base";
import { byteplusFetch, ErrorBody, validateBytePlusKey } from "../byteplus";
import { requestedSize } from "../requested-size";
import type { ImageProvider } from "../types";

type RawImageResult = { url: string; format: ImageFormat } & RawResult;

const Generated = z.object({
	data: z.array(z.union([z.object({ url: z.string() }), ErrorBody])).nonempty(),
});

const MAX_REFERENCES = 10;

// ModelArk's list price, by the output's pixels: https://docs.byteplus.com/en/docs/ModelArk/model-pricing
function usdPerOutput(pixels: number) {
	if (pixels <= (1536 * 1.05) ** 2) return 0.02;
	if (pixels <= (2048 * 1.05) ** 2) return 0.035;
	return 0.079;
}
const USD_PER_INPUT_IMAGE = 0.008;

const imageRef = (seat: number) => `Image ${seat}`;

function byteplusModel(model: string) {
	const entry = Object.values(BYTEPLUS_IMAGE_MODELS).find(
		({ id }) => id === model,
	);
	if (!entry) throw new Error(`BytePlus has no image model "${model}"`);
	return entry;
}

export class BytePlusImage
	extends BaseProvider<VendorParams<ImageGenerateParams>, RawImageResult>
	implements ImageProvider
{
	protected readonly blobConfig = { type: "image", provider: "byteplus" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateBytePlusKey(this.apiKey);
	}

	protected toFiles({ url, format }: RawImageResult): BundleFile[] {
		return [
			{
				key: "image",
				filename: `output.${format}`,
				contentType: IMAGE_MIME_TYPES[format],
				url,
			},
		];
	}

	protected async _generate(params: VendorParams<ImageGenerateParams>) {
		const entry = byteplusModel(params.model);
		const format = params.format ?? imageFormats(entry)[0];
		const { width, height } = requestedSize(entry, params);
		const cast = pictured(params.characterAssets ?? []).slice(
			0,
			MAX_REFERENCES,
		);
		const image = [
			...cast.map(({ avatarUrl }) => avatarUrl),
			...(params.referenceImages ?? []),
		].slice(0, MAX_REFERENCES);
		const { data } = await byteplusFetch(
			this.apiKey,
			"/images/generations",
			Generated,
			{
				model: entry.id,
				prompt: renderPrompt(params.prompt, seats(cast, imageRef)),
				...(image.length > 0 && { image }),
				size: `${width}x${height}`,
				output_format: format === "jpg" ? "jpeg" : format,
				watermark: false,
			},
		);
		const [first] = data;
		if ("error" in first) throw new Error(`BytePlus: ${first.error.message}`);
		return {
			url: first.url,
			format,
			costUsd:
				usdPerOutput(width * height) + image.length * USD_PER_INPUT_IMAGE,
		};
	}
}
