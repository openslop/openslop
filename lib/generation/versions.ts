import keyBy from "lodash/keyBy";
import sortBy from "lodash/sortBy";
import sum from "lodash/sum";
import type { ElementType } from "@/lib/canvas/types";
import type { AssetConnectorType, AssetResult } from "@/lib/connectors/types";
import type { JobElement } from "@/lib/gateway/base";
import { resultIdentity } from "../connectors/asset-url";
import { serializeInputs } from "./inputs";
import type { Version } from "./element-generation";

export type CommittedVersion = Version & {
	elementId: string;
	elementType: ElementType;
};

export const generatedVersion = (
	element: JobElement,
	connectorType: AssetConnectorType,
	result: AssetResult,
): CommittedVersion => ({
	elementId: element.id,
	elementType: element.type,
	connectorType,
	inputs: element.inputs,
	result,
	pinned: false,
});

export type ElementVersion = CommittedVersion & { createdAt: string };

const NO_VERSIONS: readonly ElementVersion[] = [];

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

export class VersionLog {
	private byElement = new Map<string, ElementVersion[]>();
	get = (elementId: string): readonly ElementVersion[] =>
		this.byElement.get(elementId) ?? NO_VERSIONS;

	hydrate(elementId: string, stored: ElementVersion[]) {
		const merged = {
			...keyBy(stored, versionKey),
			...keyBy(this.get(elementId), versionKey),
		};
		this.byElement.set(elementId, sortBy(merged, "createdAt"));
	}

	record(version: ElementVersion) {
		const byKey = keyBy(this.get(version.elementId), versionKey);
		this.byElement.set(
			version.elementId,
			Object.values({ ...byKey, [versionKey(version)]: version }),
		);
	}
}
