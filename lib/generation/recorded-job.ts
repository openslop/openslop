import { AssetBundle, type BundleResponse } from "@/lib/api/asset-bundle";
import type { ResultKind } from "@/lib/canvas/types";
import { bundledResult } from "@/lib/connectors/asset-url";
import type { AssetResult } from "@/lib/connectors/types";
import type { JobElement } from "@/lib/gateway/base";
import { keysOf } from "@/lib/utils";

/** Job types whose result is their bundle's one file, so the worker records it with no tab open. */
const SERVER_RECORDED = { video: "video" } as const satisfies Record<
	string,
	ResultKind
>;

type ServerRecordedType = keyof typeof SERVER_RECORDED;

export const SERVER_RECORDED_TYPES = keysOf(SERVER_RECORDED);

export const isServerRecorded = (type: string): type is ServerRecordedType =>
	Object.hasOwn(SERVER_RECORDED, type);

export const recordedResult = (
	type: ServerRecordedType,
	bundle: BundleResponse,
	costUsd: number | null,
): AssetResult => ({
	...bundledResult(SERVER_RECORDED[type], AssetBundle.fromResponse(bundle)),
	...(costUsd !== null && { costUsd }),
});

/** An element's latest job, as an editor opening the project finds it. */
export type ElementJob = {
	jobId: string;
	connectorType: ServerRecordedType;
	element: JobElement;
} & (
	| { state: "running" }
	| { state: "recorded"; result: AssetResult }
	| { state: "failed"; error: string }
);
