import { z } from "zod";
import type { ModelMeta, Tier } from "../types";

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

const shift = (tier: Tier, by: number): Tier =>
	TIERS[Math.min(TIERS.length - 1, Math.max(0, TIERS.indexOf(tier) + by))] ??
	tier;

/** Thinking longer spends more tokens and time, so each level off medium moves cost and speed one tier. */
export function reasoningMeta(
	{ cost, speed }: ModelMeta,
	level: ReasoningLevel,
): ModelMeta {
	const by =
		REASONING_LEVELS.indexOf(level) - REASONING_LEVELS.indexOf("medium");
	return { cost: shift(cost, by), speed: shift(speed, -by) };
}
