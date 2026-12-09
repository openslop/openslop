import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { pictured } from "@/lib/connectors/characters";
import { BYTEPLUS_IMAGE_MODELS } from "@/lib/connectors/image/byteplus/models";
import { renderSize, type VendorParams } from "@/lib/connectors/models";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import type { ImageGenerateParams } from "@/lib/connectors/types";
import { DEFAULT_ASPECT_RATIO } from "@/lib/project/aspect-ratio";
import { BaseProvider, type RawResult } from "../base";
import { byteplusFetch, validateBytePlusKey } from "../byteplus";
import type { ImageProvider } from "../types";

type RawImageResult = { url: string } & RawResult;

const Generated = z.object({
	data: z.array(
		z.union([
			z.object({ url: z.string() }),
			z.object({ error: z.object({ message: z.string() }) }),
		]),
	),
});

// BytePlus's published Seedream 5.5 rates: by output pixels, plus each input image.
const USD_PER_INPUT_IMAGE = 0.008;
const USD_BY_MAX_PIXELS: [number, number][] = [
	[2_601_123, 0.02],
	[4_624_220, 0.035],
	[Infinity, 0.079],
];

const seedreamCostUsd = (pixels: number, inputImages: number) =>
	(USD_BY_MAX_PIXELS.find(([max]) => pixels <= max)?.[1] ?? 0) +
	inputImages * USD_PER_INPUT_IMAGE;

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

	protected toFiles({ url }: RawImageResult): BundleFile[] {
		return [
			{ key: "image", filename: "output.png", contentType: "image/png", url },
		];
	}

	protected async _generate(params: VendorParams<ImageGenerateParams>) {
		const entry = byteplusModel(params.model);
		const size = renderSize(entry, DEFAULT_ASPECT_RATIO, params.resolution);
		const width = params.width ?? size.width;
		const height = params.height ?? size.height;
		const cast = pictured(params.characterAssets ?? []);
		const image = [
			...cast.map(({ avatarUrl }) => avatarUrl),
			...(params.referenceImages ?? []),
		];
		const { data } = await byteplusFetch(
			this.apiKey,
			"/images/generations",
			Generated,
			{
				method: "POST",
				body: {
					model: entry.id,
					prompt: renderPrompt(params.prompt, seats(cast, imageRef)),
					...(image.length > 0 && { image }),
					size: `${width}x${height}`,
					output_format: "png",
					response_format: "url",
					watermark: false,
				},
			},
		);
		const [first] = data;
		if (!first) throw new Error("BytePlus: no image returned");
		if ("error" in first) throw new Error(`BytePlus: ${first.error.message}`);
		return {
			url: first.url,
			costUsd: seedreamCostUsd(width * height, image.length),
		};
	}
}
