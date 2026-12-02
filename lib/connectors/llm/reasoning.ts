import type { LlmModelEntry, ModelEntry, ReasoningLevel, Tier } from "../types";
import { clamp } from "@/lib/utils";

type ThinkingModel = ModelEntry & {
	reasoning: readonly [ReasoningLevel, ...ReasoningLevel[]];
};

const LEVELS: Record<ReasoningLevel, { label: string; step: number }> = {
	minimal: { label: "Minimal", step: -2 },
	low: { label: "Low", step: -1 },
	medium: { label: "Medium", step: 0 },
	high: { label: "High", step: 1 },
	xhigh: { label: "Extra high", step: 2 },
};

const TIERS: readonly Tier[] = ["low", "medium", "high"];

const shift = (tier: Tier, by: number): Tier =>
	TIERS[clamp(TIERS.indexOf(tier) + by, 0, TIERS.length - 1)] ?? tier;

/** A model's own tiers are its cost and speed at medium. */
export function thinkingVariants(
	models: Record<string, ThinkingModel>,
): Record<string, LlmModelEntry> {
	return Object.fromEntries(
		Object.entries(models).flatMap(([name, { reasoning, ...entry }]) =>
			reasoning.map((level) => {
				const { label, step } = LEVELS[level];
				return [
					`${name} (${label})`,
					{
						...entry,
						reasoning: level,
						cost: shift(entry.cost, step),
						speed: shift(entry.speed, -step),
					},
				];
			}),
		),
	);
}
