import { describe, expect, it } from "vitest";
import { MODEL_GROUPS } from "../model-groups";
import { searchProviders } from "../provider-search";
import type { ConnectorType } from "../types";

/** No capability asked for: the "All" filter. */
const all: ConnectorType[] | null = null;
const groupTypes = (key: string) =>
	MODEL_GROUPS.find((group) => group.key === key)?.types ?? all;
const names = (query: string, capabilities: ConnectorType[] | null = all) =>
	searchProviders(query, capabilities).map((match) => match.provider);

describe("searchProviders", () => {
	// The hosted provider is listed too: it is what a new account already runs on.
	it("offers every connector when nothing is typed, hosted first", () => {
		expect(names("")).toEqual([
			"openslop",
			"anthropic",
			"openai",
			"fal",
			"runware",
			"cartesia",
			"elevenlabs",
		]);
	});

	it("matches a provider by name, case and spacing aside", () => {
		expect(names("  RUNWARE ")).toEqual(["runware"]);
		expect(names("runware")).toEqual(["runware"]);
	});

	// Knowing the model you want should be enough to find who serves it, hosted or not.
	it("matches a provider by a model it serves", () => {
		expect(names("claude sonnet")).toEqual(["anthropic"]);
		expect(names("claude opus")).toEqual(["openslop", "anthropic"]);
	});

	it("says which models matched, so a row can explain itself", () => {
		const OPUS = ["Claude Opus 5.5", "Claude Opus 5"];
		expect(searchProviders("claude", all)).toEqual([
			{ provider: "openslop", models: OPUS },
			{
				provider: "anthropic",
				models: [
					"Claude Fable 5.2",
					...OPUS,
					"Claude Sonnet 5.5",
					"Claude Sonnet 5",
					"Claude Haiku 5.5",
					"Claude Haiku 4.5",
				],
			},
		]);
	});

	it("names no models when the provider itself was the match", () => {
		expect(searchProviders("runware", all)).toEqual([
			{ provider: "runware", models: [] },
		]);
	});

	it("narrows to the capability being browsed", () => {
		expect(names("", groupTypes("videos"))).toEqual([
			"openslop",
			"fal",
			"runware",
		]);
		expect(names("", groupTypes("speech"))).toEqual(["openslop", "cartesia"]);
	});

	// A model can only be reached through a provider the filter still allows.
	it("keeps the capability filter over a model match", () => {
		expect(names("seedream", groupTypes("speech"))).toEqual([]);
	});

	// Under a capability tab only that tab's models can match or be the reason.
	it("ignores a model match outside the browsed capability", () => {
		expect(searchProviders("image", groupTypes("speech"))).toEqual([]);
		expect(searchProviders("scribe", groupTypes("speech"))).toEqual([]);
	});

	it("does not match a replaced model name", () => {
		expect(searchProviders("music v1", ["music"])).toEqual([]);
	});

	it("finds nothing for a query no one matches", () => {
		expect(names("midjourney")).toEqual([]);
	});
});
