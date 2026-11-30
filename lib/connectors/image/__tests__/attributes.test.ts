import { describe, expect, it } from "vitest";
import { imageAttributesFor } from "../attributes";

const offers = (model: string, format: string) =>
	imageAttributesFor({ provider: "runware", model }).offers("format", format);

describe("imageAttributesFor", () => {
	it.each(["svg", "gif"])(
		"offers %s only to a model that returns it",
		(format) => {
			expect(offers("GPT Image 2.6 Sunburst", format)).toBe(true);
			expect(offers("Seedream 5 Lite", format)).toBe(false);
		},
	);

	it.each(["GPT Image 2.6 Sunburst", "Seedream 5 Lite"])(
		"defaults %s to JPEG",
		(model) => {
			expect(
				imageAttributesFor({ provider: "runware", model }).defaultAttributes
					.format,
			).toBe("jpg");
		},
	);
});
