import sum from "lodash/sum";
import type { ElementType } from "@/lib/canvas/types";
import { resultIdentity } from "../connectors/asset-url";
import { serializeInputs } from "./inputs";
import type { Version } from "./element-generation";

export type CommittedVersion = Version & {
	elementId: string;
	elementType: ElementType;
};

export type ElementVersion = CommittedVersion & { createdAt: string };

/** One version is these inputs and this result: a regeneration from unchanged inputs is its own version. */
export const versionKey = ({
	inputs,
	result,
}: Pick<CommittedVersion, "inputs" | "result">): string =>
	`${result.uploaded ? "uploaded" : "generated"}:${resultIdentity(result)}:${serializeInputs(inputs)}`;

export const activeVersionIndex = (
	versions: readonly ElementVersion[],
	current: Version | null,
): number => {
	if (!current) return -1;
	const key = versionKey(current);
	return versions.findIndex((version) => versionKey(version) === key);
};

export const totalCostUsd = (
	versions: readonly ElementVersion[],
): number | undefined => {
	const costs = versions.flatMap(({ result }) => result.costUsd ?? []);
	return costs.length > 0 ? sum(costs) : undefined;
};
