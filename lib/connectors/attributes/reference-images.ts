import { z } from "zod";
import { storedUrl } from "@/lib/api/request-schema-fields";
import type { AttributeDef } from "./schema";

export const REFERENCE_IMAGES_ATTR = "referenceImagesOverride";

/**
 * The element's own reference images, or `undefined` when it carries no override
 * and inherits the project's. An empty array is an override that clears them.
 */
export function parseReferenceImages(
	value: string | undefined,
): string[] | undefined {
	if (value === undefined) return undefined;
	return value
		.split(",")
		.map((url) => url.trim())
		.filter(Boolean);
}

export const serializeReferenceImages = (urls: string[]): string =>
	urls.join(",");

const storedImages = z.array(storedUrl("A reference image"));

export const imagesEdit = {
	kind: "images",
	value: z
		.string()
		.refine(
			(value) => storedImages.safeParse(parseReferenceImages(value)).success,
			{ error: "Reference images must be files in our store" },
		)
		.describe("Image URLs, comma-separated. Empty clears them."),
} as const;

/** No default: an absent value is what makes an element inherit the project's references. */
export const referenceImagesDef = (
	max: number,
	continuity?: true,
): AttributeDef => ({
	key: REFERENCE_IMAGES_ATTR,
	label: "References",
	edit: { ...imagesEdit, max, continuity },
	perModel: true,
});
