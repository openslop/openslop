import { describe, expect, it } from "vitest";
import type { AssetResult } from "@/lib/connectors/types";
import { inputsFor } from "./_graph";
import { totalCostUsd, VersionLog, type ElementVersion } from "../versions";

const result = (imageUrl: string): AssetResult => ({
	imageUrl,
	durationSec: 0,
});

type ReadyElementVersion = Extract<ElementVersion, { state: "ready" }>;

const AT = "2026-01-01T00:00:00.000Z";
const LATER = "2026-02-02T00:00:00.000Z";

const version = (
	prompt: string,
	createdAt = AT,
	url = `${prompt}.png`,
): ReadyElementVersion => ({
	state: "ready",
	id: url,
	elementId: "a",
	createdAt,
	connectorType: "image",
	elementType: "image",
	inputs: inputsFor(prompt),
	result: result(url),
	pinned: false,
});

describe("VersionLog", () => {
	it("keeps each version the same inputs made, newest last", () => {
		const log = new VersionLog();
		log.record(version("a"));
		const again = version("a", LATER, "redone.png");
		log.record(again);

		expect(log.get("a")).toEqual([version("a"), again]);
	});

	it("keeps one version per result, overwriting the same result recorded again", () => {
		const log = new VersionLog();
		log.record(version("a"));
		log.record(version("a"));

		expect(log.get("a")).toEqual([version("a")]);
	});

	it("keeps versions from different inputs side by side, oldest first", () => {
		const log = new VersionLog();
		log.record(version("a"));
		log.record(version("b", LATER));

		expect(log.get("a")).toEqual([version("a"), version("b", LATER)]);
	});

	it("files an upload beside the version it was made to replace", () => {
		const log = new VersionLog();
		const uploaded = { ...version("a", LATER, "upload.png"), pinned: true };
		log.record(version("a"));
		log.record(uploaded);

		expect(log.get("a")).toEqual([version("a"), uploaded]);
	});

	it("orders hydrated versions by their timestamps", () => {
		const log = new VersionLog();
		log.hydrate("a", [version("late", LATER), version("early")]);
		expect(log.get("a").map((v) => v.inputs.prompt)).toEqual(["early", "late"]);
		expect(log.isHydrated("a")).toBe(true);
	});

	it("reports an element as unhydrated until its stored versions arrive", () => {
		const log = new VersionLog();
		expect(log.isHydrated("a")).toBe(false);
		expect(log.get("a")).toEqual([]);
	});

	it("keeps versions recorded while the read was in flight, in date order", () => {
		const log = new VersionLog();
		log.record(version("new", LATER));
		log.record(version("same"));
		log.hydrate("a", [
			version("same"),
			version("old", "2025-12-01T00:00:00.000Z"),
		]);

		expect(log.get("a")).toEqual([
			version("old", "2025-12-01T00:00:00.000Z"),
			version("same"),
			version("new", LATER),
		]);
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
