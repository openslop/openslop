import { AssetBundle, type BundleResponse } from "@/lib/api/asset-bundle";
import type { ResultKind } from "@/lib/canvas/types";
import { bundledResult } from "@/lib/connectors/asset-url";
import type { AssetResult } from "@/lib/connectors/types";
import type { JobElement } from "@/lib/gateway/base";
import { keysOf } from "@/lib/utils";
import type { CommittedVersion } from "./versions";

/** Job types whose result is their bundle's one file, so it lands with no tab open. */
const SERVER_LANDED = { video: "video" } as const satisfies Record<
	string,
	ResultKind
>;

export type ServerLandedType = keyof typeof SERVER_LANDED;

export const SERVER_LANDED_TYPES = keysOf(SERVER_LANDED);

export const isServerLanded = (type: string): type is ServerLandedType =>
	Object.hasOwn(SERVER_LANDED, type);

export const landedResult = (
	type: ServerLandedType,
	bundle: BundleResponse,
	costUsd: number | null,
): AssetResult => ({
	...bundledResult(SERVER_LANDED[type], AssetBundle.fromResponse(bundle)),
	...(costUsd !== null && { costUsd }),
});

export const landedVersion = (
	element: JobElement,
	connectorType: ServerLandedType,
	result: AssetResult,
): CommittedVersion => ({
	elementId: element.id,
	elementType: element.type,
	connectorType,
	inputs: element.inputs,
	result,
	pinned: false,
});

/** An element's latest job, as an editor opening the project finds it. */
export type ElementJob = {
	jobId: string;
	connectorType: ServerLandedType;
	element: JobElement;
} & (
	| { state: "running" }
	| { state: "landed"; result: AssetResult }
	| { state: "failed"; error: string }
);
