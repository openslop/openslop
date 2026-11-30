import { describe, expect, it } from "vitest";
import { imageAttributesFor } from "../attributes";

const offersSvg = (model: string) =>
	imageAttributesFor({ provider: "runware", model }).offers("format", "svg");

describe("imageAttributesFor", () => {
	it("offers SVG only to a model that returns it", () => {
		expect(offersSvg("GPT Image 2.6 Sunburst")).toBe(true);
		expect(offersSvg("Seedream 5 Lite")).toBe(false);
	});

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
