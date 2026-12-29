import { describe, expect, it } from "vitest";
import { videoAttributesFor } from "../attributes";

describe("videoAttributesFor", () => {
	it.each([
		{ model: "Seedance 2.5", resolution: "720p" },
		{ model: "Kling 3 Omni Pro", resolution: "1080p" },
	])(
		"defaults $model to $resolution, the first it renders",
		({ model, resolution }) => {
			expect(
				videoAttributesFor({ provider: "runware", model }).defaultAttributes
					.resolution,
			).toBe(resolution);
		},
	);

	it("offers a resolution only to a model that renders it", () => {
		const offers1080p = (model: string) =>
			videoAttributesFor({ provider: "runware", model }).offers(
				"resolution",
				"1080p",
			);

		expect(offers1080p("Seedance 2.5")).toBe(true);
		expect(offers1080p("Seedance 2 Fast")).toBe(false);
	});
});
