import { describe, expect, it } from "vitest";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { REFERENCE_IMAGES_ATTR } from "@/lib/connectors/attributes/reference-images";
import { RUNWARE_IMAGE_MODELS } from "@/lib/connectors/image/runware/models";
import { listModels, modelEntry } from "@/lib/connectors/models";
import { FAL_MUSIC_MODELS } from "@/lib/connectors/music/fal/models";
import { priceUsd } from "@/lib/connectors/provider-catalog";
import { ELEVENLABS_SFX_MODELS } from "@/lib/connectors/sfx/elevenlabs/models";
import { CARTESIA_TTS_MODELS } from "@/lib/connectors/tts/cartesia/models";
import type { AssetConnectorType, ModelRef } from "@/lib/connectors/types";
import { RUNWARE_VIDEO_MODELS } from "@/lib/connectors/video/runware/models";
import { estimateUsd } from "../estimate";
import { imageNode } from "./_graph";

const estimate = (
	connectorType: AssetConnectorType,
	model: ModelRef,
	{
		prompt = "",
		attributes = {},
	}: { prompt?: string; attributes?: Record<string, string> } = {},
) => {
	const base = imageNode("n", [], { prompt, attributes, connectorType });
	return estimateUsd({ ...base, request: { ...base.request, model } });
};

const kling = (attributes?: Record<string, string>) =>
	estimate(
		"video",
		{ provider: "runware", model: "Kling 4 Omni" },
		{ attributes },
	);

const { resolutions, usdPerSec } = RUNWARE_VIDEO_MODELS["Kling 4 Omni"];
const { usdPerImage } = RUNWARE_IMAGE_MODELS["Muse Image"];

describe("estimateUsd", () => {
	it("prices an image at its model's rate", () => {
		expect(
			estimate("image", { provider: "runware", model: "Muse Image" }),
		).toBe(usdPerImage);
	});

	it.each(resolutions)("prices a %s video by the second", (resolution) => {
		expect(kling({ resolution, duration: "5" })).toBeCloseTo(
			usdPerSec[resolution] * 5,
		);
	});

	it("prices a video at its first resolution and the default length when unset", () => {
		expect(kling()).toBeCloseTo(
			usdPerSec[resolutions[0]] * DEFAULT_DURATION_SEC,
		);
	});

	it("prices speech by the characters it reads", () => {
		const prompt = "Hello there";

		expect(
			estimate(
				"speech",
				{ provider: "cartesia", model: "Sonic 3.6" },
				{ prompt },
			),
		).toBe(prompt.length * CARTESIA_TTS_MODELS["Sonic 3.6"].usdPerCharacter);
	});

	it("prices a sound effect per run", () => {
		const model = "Eleven Text to Sound v3";

		expect(estimate("sound", { provider: "elevenlabs", model })).toBe(
			ELEVENLABS_SFX_MODELS[model].usdPerRun,
		);
	});

	it("adds the platform fee to hosted runs", () => {
		expect(
			estimate("image", { provider: "openslop", model: "Muse Image" }),
		).toBe(priceUsd("openslop", usdPerImage));
	});

	it("charges nothing for a voice", () => {
		const node = imageNode("n", [], {
			prompt: "warm",
			connectorType: "speech",
		});
		const model = { provider: "openslop", model: "Sonic 3.6" } as const;

		expect(
			estimateUsd({
				...node,
				elementType: "asset_voice",
				request: { ...node.request, model },
			}),
		).toBe(0);
	});

	it("adds each reference image at the model's rate", () => {
		const model = "Grok Imagine 2.0";
		const grok = RUNWARE_IMAGE_MODELS[model];
		const node = {
			...imageNode("n", [], {
				prompt: "{{Ada}} waves",
				attributes: { [REFERENCE_IMAGES_ATTR]: "/a.png,/b.png" },
			}),
			dependsOn: { "Ada's image": imageNode("ada") },
		};

		expect(
			estimateUsd({
				...node,
				request: { ...node.request, model: { provider: "runware", model } },
			}),
		).toBeCloseTo(grok.usdPerImage + 3 * grok.usdPerReferenceImage);
	});

	it("prices a flat-rate song per run", () => {
		const model = "Lyria 3.5";

		expect(estimate("music", { provider: "fal", model })).toBe(
			FAL_MUSIC_MODELS[model].usdPerRun,
		);
	});

	it("leaves music unpriced where the model picks its length", () => {
		expect(
			estimate("music", { provider: "openslop", model: "Eleven Music v2.5" }),
		).toBeUndefined();
	});

	it("prices every resolution of every video model", () => {
		for (const ref of listModels("video"))
			for (const resolution of modelEntry("video", ref).resolutions)
				expect(
					estimate("video", ref, { attributes: { resolution } }),
				).toBeGreaterThan(0);
	});
});
