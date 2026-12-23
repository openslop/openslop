import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { pictured } from "@/lib/connectors/characters";
import { BYTEPLUS_IMAGE_MODELS } from "@/lib/connectors/image/byteplus/models";
import type { VendorParams } from "@/lib/connectors/models";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import type { ImageGenerateParams } from "@/lib/connectors/types";
import { BaseProvider, type RawResult } from "../base";
import { byteplusFetch, ErrorBody, validateBytePlusKey } from "../byteplus";
import { requestedSize } from "../requested-size";
import type { ImageProvider } from "../types";

type RawImageResult = { url: string } & RawResult;

const Generated = z.object({
	data: z.array(z.union([z.object({ url: z.string() }), ErrorBody])).nonempty(),
});

const MAX_REFERENCES = 10;

// ModelArk charges Seedream 5.5 by output pixels, plus each input image.
const USD_PER_INPUT_IMAGE = 0.008;
const usdPerOutput = (pixels: number) =>
	pixels <= 2_601_123 ? 0.02 : pixels <= 4_624_220 ? 0.035 : 0.079;

const seedreamCostUsd = (pixels: number, inputImages: number) =>
	usdPerOutput(pixels) + inputImages * USD_PER_INPUT_IMAGE;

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
				output_format: "png",
				response_format: "url",
				watermark: false,
			},
		);
		const [first] = data;
		if ("error" in first) throw new Error(`BytePlus: ${first.error.message}`);
		return {
			url: first.url,
			costUsd: seedreamCostUsd(width * height, image.length),
		};
	}
}
