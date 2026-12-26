import { DEFAULT_MODELS } from "@/lib/connectors/models";
import type { AssetConnectorType } from "@/lib/connectors/types";
import keyBy from "lodash/keyBy";
import type { ElementNode } from "../graph";
import type { GenerationInputs, NodeInputs } from "../inputs";

/** Dependencies labelled by their node ids. */
export const byId = (dependencies: ElementNode[]) => keyBy(dependencies, "id");

/** An image node whose prompt is its id unless given one. */
export const imageNode = (
	id: string,
	dependsOn: ElementNode[] = [],
	{
		prompt = id,
		attributes = {},
		reads = {},
		connectorType = "image",
	}: Partial<NodeInputs> & { connectorType?: AssetConnectorType } = {},
): ElementNode => ({
	id,
	inputs: { prompt, attributes, reads },
	dependsOn: byId(dependsOn),
	elementType: "image",
	request: {
		connectorType,
		model: DEFAULT_MODELS.image,
		config: {},
		projectId: "project-1",
	},
});

export const inputsFor = (
	prompt = "p",
	attributes: Record<string, string> = {},
	dependencies: Record<string, string> = {},
): GenerationInputs => ({ prompt, attributes, reads: {}, dependencies });
