import { describe, expect, it } from "vitest";
import { parseSavedProject } from "../saved-project";
import { createProjectStore } from "../store";

const failed = { state: "failed", error: "The provider refused" };

describe("parseSavedProject", () => {
	it("fills in the settings a saved row never stored", () => {
		const content = parseSavedProject({
			script: "<scene />",
			store: { videoSettings: { aspectRatio: "9:16" } },
			generation: { el1: failed },
		});

		expect(content.script).toBe("<scene />");
		expect(content.store.videoSettings).toEqual({
			...createProjectStore().getState().videoSettings,
			aspectRatio: "9:16",
		});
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
