import { describe, expect, it } from "vitest";
import { listModels, modelEntry } from "@/lib/connectors/models";
import {
	ASSET_CONNECTOR_TYPES,
	type AssetConnectorType,
	type ModelRef,
} from "@/lib/connectors/types";
import { estimateUsd } from "../estimate";
import { imageNode } from "./_graph";

const node = (
	connectorType: AssetConnectorType,
	model: ModelRef,
	{
		prompt = "",
		attributes = {},
	}: { prompt?: string; attributes?: Record<string, string> } = {},
) => {
	const base = imageNode("n", [], { prompt, attributes, connectorType });
	return { ...base, request: { ...base.request, model } };
};

const runware = (model: string): ModelRef => ({ provider: "runware", model });

describe("estimateUsd", () => {
	it.each([
		["Muse Image", 0.01],
		["Seedream 5 Lite", 0.035],
		["Grok Imagine 2.0", 0.06],
		["GPT Image 2.6 Sunburst", 0.0703],
	])("prices one %s image at Runware's rate", (model, usd) => {
		expect(estimateUsd(node("image", runware(model)))).toBe(usd);
	});

	it.each([
		["Seedance 2 Fast", "720p", 0.131],
		["Seedance 2.5", "720p", 0.233],
		["Seedance 2.5", "1080p", 0.573],
		["Kling 3 Omni", "720p", 0.112],
		["Kling 3 Omni Pro", "1080p", 0.14],
		["Kling 4 Omni", "720p", 0.157],
		["Kling 4 Omni", "1080p", 0.235],
	])(
		"prices %s video at %s by Runware's rate per second",
		(model, resolution, usdPerSec) => {
			expect(
				estimateUsd(
					node("video", runware(model), {
						attributes: { resolution, duration: "5" },
					}),
				),
			).toBeCloseTo(usdPerSec * 5);
		},
	);

	it.each([
		["Seedance 2.5", "1080p", 1.164],
		["Kling 4 Omni", "720p", 0.157],
	])(
		"prices fal's %s at %s by fal's rate per second",
		(model, resolution, usdPerSec) => {
			expect(
				estimateUsd(
					node(
						"video",
						{ provider: "fal", model },
						{ attributes: { resolution, duration: "8" } },
					),
				),
			).toBeCloseTo(usdPerSec * 8);
		},
	);

	it("prices a video at its first resolution and the default length when unset", () => {
		expect(estimateUsd(node("video", runware("Kling 4 Omni")))).toBeCloseTo(
			0.157 * 10,
		);
	});

	it("prices speech by the characters it reads", () => {
		expect(
			estimateUsd(
				node(
					"tts",
					{ provider: "cartesia", model: "Sonic 3.6" },
					{ prompt: "Hello there" },
				),
			),
		).toBeCloseTo((11 * 299) / 8_000_000);
	});

	it("prices a sound effect per run", () => {
		expect(
			estimateUsd(
				node("sfx", {
					provider: "elevenlabs",
					model: "Eleven Text to Sound v3",
				}),
			),
		).toBeCloseTo(299 / 9000);
	});

	it("adds the platform fee to hosted runs", () => {
		expect(
			estimateUsd(node("image", { provider: "openslop", model: "Muse Image" })),
		).toBeCloseTo(0.0125);
	});

	it("charges nothing for a voice", () => {
		expect(
			estimateUsd(node("voice", { provider: "openslop", model: "Sonic 3.6" })),
		).toBe(0);
	});

	it("leaves music unpriced, since the model picks its length", () => {
		expect(
			estimateUsd(
				node("music", { provider: "openslop", model: "Eleven Music v2.5" }),
			),
		).toBeUndefined();
	});

	it("prices every resolution of every video model", () => {
		for (const { provider, model } of listModels("video"))
			for (const resolution of modelEntry("video", { provider, model })
				.resolutions)
				expect(
					estimateUsd(
						node("video", { provider, model }, { attributes: { resolution } }),
					),
				).toBeGreaterThan(0);
	});

	it.each(ASSET_CONNECTOR_TYPES)("estimates every %s model", (type) => {
		for (const { provider, model } of listModels(type))
			expect(() =>
				estimateUsd(node(type, { provider, model }, { prompt: "x" })),
			).not.toThrow();
	});
});
