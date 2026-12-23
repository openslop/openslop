import { createElementConnector } from "@/lib/connectors/factory";
import type { AssetResult } from "@/lib/connectors/types";
import type { GenerationNode } from "./graph";

export function generateForElement(
	{ request, inputs }: GenerationNode,
	dependencies: Record<string, AssetResult>,
	signal?: AbortSignal,
): Promise<AssetResult> {
	return createElementConnector(request).generate(
		{ prompt: inputs.prompt, ...inputs.attributes },
		{ dependencies, reads: inputs.reads, signal },
	);
}
