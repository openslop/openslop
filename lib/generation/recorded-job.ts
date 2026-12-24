import { AssetBundle, type BundleResponse } from "@/lib/api/asset-bundle";
import { type OutputType, outputKindOf } from "@/lib/canvas/types";
import { bundledResult } from "@/lib/connectors/asset-url";
import type { AssetResult } from "@/lib/connectors/types";
import type { JobElement } from "@/lib/gateway/base";

/** Job types whose result is their bundle's one file, so the worker records it with no tab open. */
export const SERVER_RECORDED_TYPES = [
	"video",
] as const satisfies readonly OutputType[];

type ServerRecordedType = (typeof SERVER_RECORDED_TYPES)[number];

export const isServerRecorded = (type: string): type is ServerRecordedType =>
	(SERVER_RECORDED_TYPES as readonly string[]).includes(type);

export const recordedResult = (
	type: ServerRecordedType,
	bundle: BundleResponse,
	costUsd: number | null,
): AssetResult => ({
	...bundledResult(outputKindOf(type), AssetBundle.fromResponse(bundle)),
	costUsd: costUsd ?? undefined,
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
