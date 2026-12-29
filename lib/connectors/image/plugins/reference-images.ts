import { referenceUrls } from "@/lib/canvas/assets";
import {
	parseReferenceImages,
	REFERENCE_IMAGES_ATTR,
	serializeReferenceImages,
} from "@/lib/connectors/attributes/reference-images";
import type { ConnectorPlugin } from "@/lib/connectors/types";
import type { Read } from "@/lib/generation/declare";
import type { NodeInputs } from "@/lib/generation/inputs";

export type ParamsWithReferenceImages = {
	prompt: string;
	referenceImages?: string[];
	[REFERENCE_IMAGES_ATTR]?: string;
};

const PROJECT_REFERENCES = "the reference images";

/** Read only while inherited, so an override neither reads nor stales on the project's. */
const inheritedReferences: Read = (
	{ generationAttributes: attrs = {} },
	{ canvas },
) => ({
	[PROJECT_REFERENCES]:
		attrs[REFERENCE_IMAGES_ATTR] === undefined
			? serializeReferenceImages(referenceUrls(canvas))
			: undefined,
});

const referencesOf = (
	override: string | undefined,
	reads: Record<string, string> | undefined,
) => parseReferenceImages(override ?? reads?.[PROJECT_REFERENCES]) ?? [];

/** The reference images a node's run sends, its own or the project's. */
export const nodeReferenceImages = ({ attributes, reads }: NodeInputs) =>
	referencesOf(attributes[REFERENCE_IMAGES_ATTR]?.toString(), reads);

export function createReferenceImagesPlugin(): ConnectorPlugin<ParamsWithReferenceImages> {
	return {
		name: "reference-images",
		reads: [inheritedReferences],
		beforeGenerate(params, ctx) {
			const { [REFERENCE_IMAGES_ATTR]: override, ...rest } = params;
			return { ...rest, referenceImages: referencesOf(override, ctx.reads) };
		},
	};
}
