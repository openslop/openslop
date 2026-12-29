import { describe, expect, it } from "vitest";
import { FORMAT_TYPES } from "../format-types";
import { mediaSetup, setupModels } from "../media-setup";

const base = { formatTypes: [], switches: {}, picks: {}, connected: [] };

describe("mediaSetup", () => {
	it("sets someone who picked nothing up as if just exploring", () => {
		expect(mediaSetup(base).active).toEqual([
			"text",
			"image",
			"video",
			"speech",
			"music",
			"sound",
		]);
	});

	it("keeps a person's own pick over the default", () => {
		const pick = { provider: "fal", model: "Seedance 2.5" } as const;
		expect(
			mediaSetup({
				...base,
				formatTypes: ["anime"],
				picks: { video: pick },
			}).choices.video,
		).toEqual(pick);
	});

	it("suggests each format type's models", () => {
		const suggested = FORMAT_TYPES.map(({ id }) => {
			const { active, choices } = mediaSetup({ ...base, formatTypes: [id] });
			const models = active.map(
				(media) => `${choices[media].provider} ${choices[media].model}`,
			);
			return `${id}: ${models.join(", ")}`;
		});
		expect(suggested).toMatchInlineSnapshot(`
			[
			  "micro-dramas: anthropic Claude Opus 5.5, fal Seedance 2.5, fal Eleven Music v2.5",
			  "pov-stories: anthropic Claude Opus 5.5, fal Seedance 2.5, cartesia Sonic 3.6, fal Eleven Music v2.5, elevenlabs Eleven Text to Sound v3",
			  "ads: anthropic Claude Opus 5.5, runware Seedream 5 Lite, runware Kling 3 Omni, cartesia Sonic 3.6, fal Eleven Music v2.5",
			  "documentaries: anthropic Claude Opus 5.5, runware Seedream 5 Lite, runware Kling 3 Omni, cartesia Sonic 3.6, fal Eleven Music v2.5",
			  "true-crime: anthropic Claude Opus 5.5, fal Seedance 2.5, cartesia Sonic 3.6, fal Eleven Music v2.5, elevenlabs Eleven Text to Sound v3",
			  "ambience: anthropic Claude Opus 5.5, fal Seedance 2.5, fal Eleven Music v2.5, elevenlabs Eleven Text to Sound v3",
			  "exploring: anthropic Claude Opus 5.5, runware Seedream 5 Lite, runware Kling 3 Omni, cartesia Sonic 3.6, fal Eleven Music v2.5, elevenlabs Eleven Text to Sound v3",
			  "explainers: anthropic Claude Opus 5.5, runware Seedream 5 Lite, runware Kling 3 Omni, cartesia Sonic 3.6, fal Eleven Music v2.5",
			  "shorts: anthropic Claude Opus 5.5, fal Seedance 2.5, cartesia Sonic 3.6, fal Eleven Music v2.5",
			  "music-videos: anthropic Claude Opus 5.5, fal Seedance 2.5, fal Eleven Music v2.5",
			  "anime: anthropic Claude Opus 5.5, fal Seedance 2.5, cartesia Sonic 3.6, fal Eleven Music v2.5",
			  "stickman-explainers: anthropic Claude Opus 5.5, runware Seedream 5 Lite, cartesia Sonic 3.6",
			  "bedtime-stories: anthropic Claude Opus 5.5, runware Seedream 5 Lite, cartesia Sonic 3.6, elevenlabs Eleven Music v2.5, elevenlabs Eleven Text to Sound v3",
			  "childrens-animation: anthropic Claude Opus 5.5, fal Seedance 2.5, cartesia Sonic 3.6, fal Eleven Music v2.5",
			  "animation: anthropic Claude Opus 5.5, runware Kling 3 Omni, cartesia Sonic 3.6",
			  "cinematic: anthropic Claude Opus 5.5, fal Seedance 2.5, fal Eleven Music v2.5",
			  "motion-graphics: anthropic Claude Opus 5.5, fal Seedance 2.5, cartesia Sonic 3.6, fal Eleven Music v2.5",
			  "ugc-ads: anthropic Claude Opus 5.5, fal Seedance 2.5, cartesia Sonic 3.6, fal Eleven Music v2.5",
			  "audiobooks: anthropic Claude Opus 5.5, cartesia Sonic 3.6, elevenlabs Eleven Music v2.5, elevenlabs Eleven Text to Sound v3",
			]
		`);
	});

	it("asks for a key only for providers the active media use", () => {
		const { providers } = mediaSetup({
			...base,
			formatTypes: ["stickman-explainers"],
		});
		expect(providers).toEqual(["anthropic", "runware", "cartesia"]);
	});
});

describe("setupModels", () => {
	const setup = mediaSetup({ ...base, formatTypes: ["stickman-explainers"] });

	it("saves each active media's choice, and nothing for one that is off", () => {
		const models = setupModels(setup);
		expect(models.speech).toEqual(setup.choices.speech);
		expect(models.image).toEqual(setup.choices.image);
		expect(models).not.toHaveProperty("video");
	});

	it("runs captions on a provider the setup already connects", () => {
		expect(setup.providers).toContain(setupModels(setup).captions?.provider);
	});

	it("leaves captions alone when no connected provider offers it", () => {
		expect(
			setupModels({ ...setup, providers: ["anthropic"] }).captions,
		).toBeUndefined();
	});
});
