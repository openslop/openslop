import { describe, expect, it } from "vitest";
import { keysOf } from "@/lib/utils";
import { sfxAttributesFor } from "../attributes";
import { FAL_SFX_MODELS } from "../fal/models";

describe("sfxAttributesFor", () => {
	it.each(keysOf(FAL_SFX_MODELS))(
		"offers %s a duration from a second up to its longest",
		(model) => {
			const schema = sfxAttributesFor({ provider: "fal", model });
			const { maxDurationSec } = FAL_SFX_MODELS[model];

			expect(schema.offers("duration", "1")).toBe(true);
			expect(schema.offers("duration", String(maxDurationSec))).toBe(true);
			expect(schema.offers("duration", String(maxDurationSec + 1))).toBe(false);
		},
	);

	it("offers none on a model that picks its own length", () => {
		const { keys } = sfxAttributesFor({
			provider: "elevenlabs",
			model: "Eleven Text to Sound v3",
		});

		expect(keys).not.toContain("duration");
	});
});
