import { describe, expect, it } from "vitest";
import { mediaSetup } from "../media-setup";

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
