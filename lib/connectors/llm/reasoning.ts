import { z } from "zod";
import type { ModelMeta, Tier } from "../types";
import { clamp } from "@/lib/utils";

export const REASONING_LEVELS = ["low", "medium", "high"] as const;
export const ReasoningLevelSchema = z.enum(REASONING_LEVELS);
export type ReasoningLevel = z.infer<typeof ReasoningLevelSchema>;

export const DEFAULT_REASONING: ReasoningLevel = "medium";

export const REASONING_LABELS: Record<ReasoningLevel, string> = {
	low: "Low",
	medium: "Medium",
	high: "High",
};

const TIERS: readonly Tier[] = ["low", "medium", "high"];

const STEP: Record<ReasoningLevel, number> = { low: -1, medium: 0, high: 1 };

const shift = (tier: Tier, by: number): Tier =>
	TIERS[clamp(TIERS.indexOf(tier) + by, 0, TIERS.length - 1)] ?? tier;

/** Thinking longer spends more tokens and time, so each level off medium moves cost and speed one tier. */
export function reasoningMeta(
	{ cost, speed }: ModelMeta,
	level: ReasoningLevel,
): ModelMeta {
	return { cost: shift(cost, STEP[level]), speed: shift(speed, -STEP[level]) };
}
