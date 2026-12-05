import { describe, expect, it } from "vitest";
import { parseSavedProject } from "../saved-project";

const failed = { state: "failed", error: "The provider refused" };

describe("parseSavedProject", () => {
	it("types the JSON columns of a saved row", () => {
		const content = parseSavedProject({
			script: "<scene />",
			store: { videoSettings: { aspectRatio: "9:16" } },
			generation: { el1: failed },
		});

		expect(content.script).toBe("<scene />");
		expect(content.store.videoSettings.aspectRatio).toBe("9:16");
		expect(content.generation.el1).toEqual(failed);
	});

	it("throws on a structurally wrong row", () => {
		expect(() =>
			parseSavedProject({ script: null, store: {}, generation: {} }),
		).toThrow();
		expect(() =>
			parseSavedProject({
				script: "",
				store: {},
				generation: { el1: { state: "ready" } },
			}),
		).toThrow();
	});
});
