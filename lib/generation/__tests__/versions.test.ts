import { describe, expect, it } from "vitest";
import { inputsFor } from "./_graph";
import { AT } from "./_history";
import {
	activeVersionIndex,
	totalCostUsd,
	type ElementVersion,
} from "../versions";

const LATER = "2026-02-02T00:00:00.000Z";

const version = (
	prompt: string,
	createdAt = AT,
	url = `${prompt}.png`,
): ElementVersion => ({
	elementId: "a",
	createdAt,
	elementType: "image",
	inputs: inputsFor(prompt),
	result: { imageUrl: url, durationSec: 0 },
	pinned: false,
});

describe("activeVersionIndex", () => {
	it("tells versions from the same inputs apart by their result", () => {
		const regenerated = [version("a"), version("a", LATER, "redone.png")];
		expect(
			activeVersionIndex(regenerated, version("a", LATER, "redone.png")),
		).toBe(1);
	});

	it("highlights nothing when the element has no result", () => {
		expect(activeVersionIndex([version("a")], null)).toBe(-1);
	});
});

describe("totalCostUsd", () => {
	const costing = (prompt: string, costUsd?: number): ElementVersion => {
		const base = version(prompt);
		return { ...base, result: { ...base.result, costUsd } };
	};

	it("sums the versions that have a cost", () => {
		expect(
			totalCostUsd([costing("a", 0.25), costing("b"), costing("c", 0.5)]),
		).toBe(0.75);
	});

	it("has no total when no version has a cost", () => {
		expect(totalCostUsd([costing("a")])).toBeUndefined();
	});
});
