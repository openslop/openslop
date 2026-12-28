import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { pictured } from "@/lib/connectors/characters";
import {
	IMAGE_MIME_TYPES,
	type ImageFormat,
} from "@/lib/connectors/image/enums";
import { imageFormats } from "@/lib/connectors/image/models";
import { OPENAI_IMAGE_MODELS } from "@/lib/connectors/image/openai/models";
import type { VendorParams } from "@/lib/connectors/models";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import type { ImageGenerateParams } from "@/lib/connectors/types";
import { BaseProvider, type RawResult } from "../base";
import { OPENAI_IMAGE_INPUT, validateOpenAIKey } from "../openai";
import { requestedSize } from "../requested-size";
import { resizedImage } from "../resized-image";
import type { ImageProvider } from "../types";

type RawImageResult = { data: string; format: ImageFormat } & RawResult;

const API = "https://api.openai.com/v1/images";

/** The edits endpoint takes at most 16 input images. */
const MAX_INPUT_IMAGES = 16;

// https://developers.openai.com/api/docs/pricing, USD per 1M tokens, the same for Sunburst and Flare.
export const PRICE = { textInput: 5, imageInput: 8, imageOutput: 30 };

const Usage = z.object({
	input_tokens_details: z.object({
		text_tokens: z.number(),
		image_tokens: z.number(),
	}),
	output_tokens: z.number(),
});

const ImagesResponse = z.object({
	data: z.array(z.object({ b64_json: z.string() })).min(1),
	usage: Usage,
});

const ErrorBody = z.object({ error: z.object({ message: z.string() }) });

const costUsd = ({
	input_tokens_details,
	output_tokens,
}: z.infer<typeof Usage>) =>
	(input_tokens_details.text_tokens * PRICE.textInput +
		input_tokens_details.image_tokens * PRICE.imageInput +
		output_tokens * PRICE.imageOutput) /
	1_000_000;

const imageRef = (seat: number) => `Image ${seat}`;

async function readableImage(url: string) {
	if (!OPENAI_IMAGE_INPUT.unreadable(url)) return url;
	const copy = await resizedImage(
		"openai",
		new URL(url),
		OPENAI_IMAGE_INPUT.maxEdgePx,
	);
	return copy.href;
}

const openaiModel = (model: string) =>
	Object.values(OPENAI_IMAGE_MODELS).find(({ id }) => id === model);

export class OpenAIImage
	extends BaseProvider<VendorParams<ImageGenerateParams>, RawImageResult>
	implements ImageProvider
{
	protected readonly blobConfig = { type: "image", provider: "openai" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateOpenAIKey(this.apiKey);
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
		const entry = openaiModel(params.model);
		if (!entry) throw new Error(`OpenAI has no image model "${params.model}"`);
		const format = params.format ?? imageFormats(entry)[0];
		const { width, height } = requestedSize(entry, params);
		const cast = pictured(params.characterAssets ?? []);
		const images = await Promise.all(
			[
				...cast.map(({ avatarUrl }) => avatarUrl),
				...(params.referenceImages ?? []),
			]
				.slice(0, MAX_INPUT_IMAGES)
				.map(readableImage),
		);
		const response = await fetch(
			`${API}/${images.length > 0 ? "edits" : "generations"}`,
			{
				method: "POST",
				headers: {
					Authorization: `Bearer ${this.apiKey}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					model: params.model,
					prompt: renderPrompt(params.prompt, seats(cast, imageRef)),
					size: `${width}x${height}`,
					output_format: format === "jpg" ? "jpeg" : format,
					n: 1,
					...(images.length > 0 && {
						images: images.map((url) => ({ image_url: url })),
					}),
				}),
			},
		);
		const body: unknown = await response.json().catch(() => undefined);
		if (!response.ok) {
			const refused = ErrorBody.safeParse(body);
			throw new Error(
				`OpenAI: ${refused.success ? refused.data.error.message : `answered ${response.status}`}`,
			);
		}
		const { data, usage } = ImagesResponse.parse(body);
		return { data: data[0].b64_json, format, costUsd: costUsd(usage) };
	}
}
