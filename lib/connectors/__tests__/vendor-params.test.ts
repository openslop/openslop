import { describe, expect, it } from "vitest";
import { vendorParams } from "../models";

describe("vendorParams", () => {
	it("hands the provider the id its own API takes, with the routing stripped", () => {
		expect(
			vendorParams("image", {
				prompt: "a cat",
				provider: "runware",
				model: "Seedream 5 Lite",
			}),
		).toEqual({
			prompt: "a cat",
			model: "bytedance:seedream@5.0-lite",
		});
	});
});
