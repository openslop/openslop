import { describe, expect, it } from "vitest";
import { createImageAssetPlugin } from "@/lib/connectors/image/plugins/image-asset";
import { runBeforeGenerate } from "../plugins";

const plugin = createImageAssetPlugin("character");

describe("image-asset plugin", () => {
	it("draws the named asset from its description, beside the other params", async () => {
		const params = {
			prompt: "A young girl with red hair",
			name: "Alice",
			model: "Seedream 5 Lite",
		};

		await expect(runBeforeGenerate([plugin], params, {})).resolves.toEqual({
			prompt: expect.stringMatching(/Alice.*A young girl with red hair/),
			model: "Seedream 5 Lite",
		});
	});

	it("refuses to draw an image of nobody rather than one of 'undefined'", async () => {
		await expect(
			runBeforeGenerate([plugin], { prompt: "A young girl with red hair" }, {}),
		).rejects.toThrow("needs the character's name");
	});
});
