import upperFirst from "lodash/upperFirst";
import { describe, expect, it } from "vitest";
import { getTemplate } from "@/lib/templates/templates";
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

	it("asks for a key only for providers the active media use", () => {
		const { providers } = mediaSetup({
			...base,
			formatTypes: ["stickman-explainers"],
		});
		expect(providers).toEqual(["anthropic", "runware", "cartesia"]);
	});

	it.each([
		["stickman-explainers", "stick-explainer"],
		["true-crime", "true-crime"],
		["pov-stories", "pov-life"],
		["bedtime-stories", "sleep-story"],
	])(
		"turns on the media %s needs for its template, %s",
		(formatType, templateId) => {
			const { exampleText } = getTemplate(templateId);
			const visuals = (["image", "video"] as const).filter((media) =>
				exampleText.includes(`#${upperFirst(media)}:`),
			);
			expect(visuals).not.toEqual([]);
			expect(mediaSetup({ ...base, formatTypes: [formatType] }).active).toEqual(
				expect.arrayContaining(visuals),
			);
		},
	);
});

describe("setupModels", () => {
	const setup = mediaSetup({ ...base, formatTypes: ["stickman-explainers"] });

	it("saves each active media's choice, and nothing for one that is off", () => {
		const models = setupModels(setup);
		expect(models.speech).toEqual(setup.choices.speech);
		expect(models.image).toEqual(setup.choices.image);
		expect(models).not.toHaveProperty("music");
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
