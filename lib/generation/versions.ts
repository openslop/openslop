import keyBy from "lodash/keyBy";
import sortBy from "lodash/sortBy";
import sum from "lodash/sum";
import type { ElementType } from "@/lib/canvas/types";
import type { Version } from "./element-generation";

export type CommittedVersion = Version & {
	elementId: string;
	elementType: ElementType;
};

export type ElementVersion = CommittedVersion & { createdAt: string };

const NO_VERSIONS: readonly ElementVersion[] = [];

export const totalCostUsd = (
	versions: readonly ElementVersion[],
): number | undefined => {
	const costs = versions.flatMap((version) =>
		version.state === "ready" ? (version.result.costUsd ?? []) : [],
	);
	return costs.length > 0 ? sum(costs) : undefined;
};

export class VersionLog {
	private byElement = new Map<string, ElementVersion[]>();
	private hydrated = new Set<string>();

	isHydrated = (elementId: string): boolean => this.hydrated.has(elementId);

	get = (elementId: string): readonly ElementVersion[] =>
		this.byElement.get(elementId) ?? NO_VERSIONS;

	hydrate(elementId: string, stored: ElementVersion[]) {
		const merged = {
			...keyBy(stored, "id"),
			...keyBy(this.get(elementId), "id"),
		};
		this.byElement.set(elementId, sortBy(merged, "createdAt"));
		this.hydrated.add(elementId);
	}

	record(version: ElementVersion) {
		const byId = keyBy(this.get(version.elementId), "id");
		this.byElement.set(
			version.elementId,
			Object.values({ ...byId, [version.id]: version }),
		);
	}
}
