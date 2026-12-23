import { z } from "zod";
import { keysOf } from "@/lib/utils";
import type { Effort } from "../types";

export const EFFORT_LABELS: Record<Effort, string> = {
	minimal: "Minimal",
	low: "Low",
	medium: "Medium",
	high: "High",
	xhigh: "Extra high",
};

export const EffortSchema = z.enum(keysOf(EFFORT_LABELS));

export const DEFAULT_EFFORT = "medium" as const satisfies Effort;

/** Every text model takes medium or high. */
export const effortFor = (levels: readonly Effort[], wanted: Effort): Effort =>
	[wanted, DEFAULT_EFFORT].find((level) => levels.includes(level)) ?? "high";
