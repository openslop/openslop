import { createConnector } from "@/lib/connectors/factory";
import type { AssetResult, PluginContext } from "@/lib/connectors/types";
import type { GenerationNode } from "./graph";

export function generateForElement(
	{ request, inputs }: GenerationNode,
	dependencies: Record<string, AssetResult>,
	{ signal, element }: Pick<PluginContext, "signal" | "element"> = {},
): Promise<AssetResult> {
	return createConnector(
		request.connectorType,
		request.model,
		request.projectId,
		request.config,
	).generate(
		{ prompt: inputs.prompt, ...inputs.attributes },
		{ dependencies, reads: inputs.reads, signal, element },
	);
}
