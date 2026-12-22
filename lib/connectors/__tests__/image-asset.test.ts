import { describe, expect, it } from "vitest";
import { createImageAssetPlugin } from "@/lib/connectors/image/plugins/image-asset";

describe("image-asset plugin", () => {
	it("draws the named asset from its description, beside the other params", () => {
		const { beforeGenerate } = createImageAssetPlugin("character");
		const params = {
			prompt: "A young girl with red hair",
			name: "Alice",
			model: "Seedream 5 Lite",
		};

		expect(beforeGenerate?.(params, {})).toEqual({
			prompt: expect.stringMatching(/Alice.*A young girl with red hair/),
			model: "Seedream 5 Lite",
		});
	});

	it("refuses to draw an image of nobody rather than one of 'undefined'", () => {
		const { beforeGenerate } = createImageAssetPlugin("character");
		expect(() =>
			beforeGenerate?.({ prompt: "A young girl with red hair" }, {}),
		).toThrow("needs the character's name");
	});
});
