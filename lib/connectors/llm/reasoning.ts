import { z } from "zod";
import { keysOf } from "@/lib/utils";
import type { ReasoningLevel } from "../types";

export const REASONING_LABELS: Record<ReasoningLevel, string> = {
	minimal: "Minimal",
	low: "Low",
	medium: "Medium",
	high: "High",
	xhigh: "Extra high",
};

export const ReasoningLevelSchema = z.enum(keysOf(REASONING_LABELS));

export const DEFAULT_REASONING = "medium" satisfies ReasoningLevel;

/** The effort asked for if the model takes it, otherwise medium, which every text model takes. */
export const reasoningFor = (
	levels: readonly ReasoningLevel[],
	wanted: ReasoningLevel | undefined,
): ReasoningLevel =>
	wanted && levels.includes(wanted) ? wanted : DEFAULT_REASONING;
