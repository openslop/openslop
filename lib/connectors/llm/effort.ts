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

export const DEFAULT_EFFORT = "medium" satisfies Effort;

/** The effort asked for if the model takes it, otherwise medium, which every text model takes. */
export const effortFor = (
	efforts: readonly Effort[],
	wanted: Effort,
): Effort => (efforts.includes(wanted) ? wanted : DEFAULT_EFFORT);
