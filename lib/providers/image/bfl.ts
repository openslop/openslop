import type { BundleFile } from "@/lib/api/bundle-store";
import { pictured } from "@/lib/connectors/characters";
import { BFL_IMAGE_MODELS } from "@/lib/connectors/image/bfl/models";
import {
	IMAGE_MIME_TYPES,
	type ImageFormat,
} from "@/lib/connectors/image/enums";
import { imageFormats } from "@/lib/connectors/image/models";
import { renderSize, type VendorParams } from "@/lib/connectors/models";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import type { ImageGenerateParams } from "@/lib/connectors/types";
import { DEFAULT_ASPECT_RATIO } from "@/lib/project/aspect-ratio";
import { BaseProvider, type RawResult } from "../base";
import { runBfl, validateBflKey } from "../bfl";
import type { ImageProvider } from "../types";

type RawImageResult = { url: string; format: ImageFormat } & RawResult;

type ModelId = (typeof BFL_IMAGE_MODELS)[keyof typeof BFL_IMAGE_MODELS]["id"];

/** How a model takes what the others take differently. */
type Dialect = {
	maxReferences: number;
	inputs: (references: string[], format: ImageFormat) => object;
};

const FLUX_3: Dialect = {
	maxReferences: 10,
	inputs: (images) => (images.length > 0 ? { images } : {}),
};

const FLUX_2: Dialect = {
	maxReferences: 8,
	inputs: (references, format) => ({
		output_format: format === "jpg" ? "jpeg" : format,
		...Object.fromEntries(
			references.map((url, i) => [
				i === 0 ? "input_image" : `input_image_${i + 1}`,
				url,
			]),
		),
	}),
};

const DIALECTS: Record<ModelId, Dialect> = {
	"flux-3-image": FLUX_3,
	"flux-2-pro": FLUX_2,
	"flux-2-max": FLUX_2,
};

const imageRef = (seat: number) => `Image ${seat}`;

function bflModel(model: string) {
	const entry = Object.values(BFL_IMAGE_MODELS).find(({ id }) => id === model);
	if (!entry)
		throw new Error(`Black Forest Labs has no image model "${model}"`);
	return entry;
}

export class BflImage
	extends BaseProvider<VendorParams<ImageGenerateParams>, RawImageResult>
	implements ImageProvider
{
	protected readonly blobConfig = { type: "image", provider: "bfl" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateBflKey(this.apiKey);
	}

	protected toFiles({ url, format }: RawImageResult): BundleFile[] {
		return [
			{
				key: "image",
				filename: `output.${format}`,
				url,
				contentType: IMAGE_MIME_TYPES[format],
			},
		];
	}

	protected async _generate(params: VendorParams<ImageGenerateParams>) {
		const entry = bflModel(params.model);
		const { maxReferences, inputs } = DIALECTS[entry.id];
		const format = params.format ?? imageFormats(entry)[0];
		const { width, height } = renderSize(
			entry,
			DEFAULT_ASPECT_RATIO,
			params.resolution,
		);
		const cast = pictured(params.characterAssets ?? []).slice(0, maxReferences);
		const references = [
			...cast.map(({ avatarUrl }) => avatarUrl),
			...(params.referenceImages ?? []),
		].slice(0, maxReferences);
		const { url, costUsd } = await runBfl(this.apiKey, entry.id, {
			prompt: renderPrompt(params.prompt, seats(cast, imageRef)),
			width: params.width ?? width,
			height: params.height ?? height,
			...inputs(references, format),
		});
		return { url, format, costUsd };
	}
}
