import { createConnector } from "@/lib/connectors/factory";
import type { AssetResult, PluginContext } from "@/lib/connectors/types";
import { awaitOutput, pollJob } from "@/lib/gateway/http";
import type { GenerationNode } from "./graph";
import { landedResult, type ElementJob } from "./job-landing";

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

/** Waits out a job an earlier tab submitted, as the result it lands on its element. */
export async function awaitElementJob(
	{ jobId, connectorType }: Pick<ElementJob, "jobId" | "connectorType">,
	signal: AbortSignal,
): Promise<AssetResult> {
	const { bundle, costUsd } = await awaitOutput(() => pollJob(jobId, signal));
	return landedResult(connectorType, bundle, costUsd);
}
