import { z } from "zod";
import {
	ASSET_CONNECTOR_TYPES,
	type AssetConnectorType,
} from "@/lib/connectors/types";

export type ConcurrencyLimits = Record<AssetConnectorType, number>;

/** How many elements of one type may generate at once, as a user can set it. */
export const CONCURRENCY_RANGE = { min: 1, max: 10 } as const;

/** Keeps our shared provider keys under their rate limits. */
export const DEFAULT_CONCURRENCY_LIMITS: ConcurrencyLimits = {
	video: 3,
	image: 3,
	speech: 1,
	music: 1,
	sound: 1,
	captions: 1,
};

/** The limits a user changed from the defaults; anything else on the record is dropped. */
export const concurrencyLimitsSchema = z
	.partialRecord(
		z.enum(ASSET_CONNECTOR_TYPES),
		z.number().int().min(CONCURRENCY_RANGE.min).max(CONCURRENCY_RANGE.max),
	)
	.catch({});

export type ChangedConcurrencyLimits = z.infer<typeof concurrencyLimitsSchema>;

export const withDefaultLimits = (
	changed?: ChangedConcurrencyLimits,
): ConcurrencyLimits => ({ ...DEFAULT_CONCURRENCY_LIMITS, ...changed });
