import { describe, expect, it } from "vitest";
import { mediaSetup, setupModels } from "../media-setup";

const base = { formatTypes: [], switches: {}, picks: {}, connected: [] };

describe("mediaSetup", () => {
	it("sets someone who picked nothing up as if just exploring", () => {
		expect(mediaSetup(base).active).toEqual([
			"text",
			"images",
			"videos",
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
				picks: { videos: pick },
			}).choices.videos,
		).toEqual(pick);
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

	it("saves each active media's choice for every type in its group", () => {
		const models = setupModels(setup);
		expect(models.voice).toEqual(setup.choices.speech);
		expect(models.tts).toEqual(setup.choices.speech);
		expect(models.image).toEqual(setup.choices.images);
	});

	it("runs STT on a provider the setup already connects", () => {
		expect(setup.providers).toContain(setupModels(setup).stt?.provider);
	});

	it("leaves STT alone when no connected provider offers it", () => {
		expect(
			setupModels({ ...setup, providers: ["anthropic"] }).stt,
		).toBeUndefined();
	});
});
