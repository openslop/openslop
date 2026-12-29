import { describe, expect, it } from "vitest";
import { sfxAttributesFor } from "../attributes";
import { FAL_SFX_MODELS } from "../fal/models";

describe("sfxAttributesFor", () => {
	it("offers a duration from a second up to the model's longest", () => {
		const schema = sfxAttributesFor({ provider: "fal", model: "MMAudio v2" });
		const { maxDurationSec } = FAL_SFX_MODELS["MMAudio v2"];

		expect(schema.offers("duration", "1")).toBe(true);
		expect(schema.offers("duration", String(maxDurationSec))).toBe(true);
		expect(schema.offers("duration", String(maxDurationSec + 1))).toBe(false);
	});

	it("offers none on a model that picks its own length", () => {
		const { keys } = sfxAttributesFor({
			provider: "fal",
			model: "Eleven Text to Sound v3",
		});

		expect(keys).not.toContain("duration");
	});
});
