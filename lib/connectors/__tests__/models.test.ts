import { describe, expect, it } from "vitest";
import {
	DEFAULT_MODELS,
	defaultModelFor,
	differsFromRecommended,
	hasModel,
	listModels,
	modalitiesFor,
	modelEntry,
	modelSourceFor,
	resolveDefaultModels,
	resolveModel,
} from "../models";
import { CONNECTOR_TYPES, type ModelRef } from "../types";

const SEEDREAM = { provider: "runware", model: "Seedream 5 Lite" } as const;
const SLOP_IMAGE = DEFAULT_MODELS.image;

describe("DEFAULT_MODELS", () => {
	it("recommends a model every type actually offers", () => {
		for (const type of CONNECTOR_TYPES) {
			expect(hasModel(type, DEFAULT_MODELS[type]), type).toBe(true);
		}
	});

	it("offers music_v2_5 and makes it the OpenSlop default", () => {
		expect(listModels("music").map(({ id }) => id)).toContain("music_v2_5");
		expect(DEFAULT_MODELS.music).toEqual({
			provider: "openslop",
			model: "Eleven Music v2.5",
		});
	});
});

describe("hasModel", () => {
	it("is true for a pair a provider lists", () => {
		expect(hasModel("image", SEEDREAM)).toBe(true);
		expect(hasModel("image", SLOP_IMAGE)).toBe(true);
	});

	// A name means nothing on a provider that doesn't serve it.
	it("is false for a name under the wrong provider", () => {
		expect(
			hasModel("video", { provider: "openslop", model: "Seedance 2.5" }),
		).toBe(false);
		expect(
			hasModel("video", { provider: "runware", model: "Seedance 2.5" }),
		).toBe(true);
	});

	it("is false for a half pair or nothing", () => {
		expect(hasModel("image", { model: "Seedream 5 Lite" })).toBe(false);
		expect(hasModel("image", { provider: "openslop" })).toBe(false);
		expect(hasModel("image", undefined)).toBe(false);
	});

	it("is false for a provider or model outside the tables", () => {
		expect(
			hasModel("image", { provider: "nope", model: "Seedream 5 Lite" }),
		).toBe(false);
		expect(
			hasModel("image", { provider: "openslop", model: "Retired v0" }),
		).toBe(false);
	});
});

describe("modelEntry", () => {
	it("reads the id the provider's own API takes", () => {
		expect(modelEntry("image", SEEDREAM).id).toBe(
			"bytedance:seedream@5.0-lite",
		);
	});

	it("throws for a pair nobody offers", () => {
		expect(() =>
			modelEntry("image", {
				provider: "anthropic",
				model: "Seedream 5 Lite",
			}),
		).toThrow('"anthropic" has no image model "Seedream 5 Lite"');
	});

	it("resolves the replaced v1 name on OpenSlop and on ElevenLabs", () => {
		for (const provider of ["openslop", "elevenlabs"] as const) {
			const ref = { provider, model: "Eleven Music v1" };
			expect(hasModel("music", ref), provider).toBe(true);
			expect(modelEntry("music", ref).id, provider).toBe("music_v2_5");
		}
	});
});

describe("resolveModel", () => {
	it("takes the first candidate the type offers", () => {
		expect(
			resolveModel("image", { model: "Seedream 5 Lite" }, SEEDREAM, SLOP_IMAGE),
		).toEqual(SEEDREAM);
	});

	it("falls back to the recommendation when no candidate resolves", () => {
		expect(
			resolveModel("image", undefined, {
				provider: "openslop",
				model: "Retired v0",
			}),
		).toEqual(SLOP_IMAGE);
		expect(resolveModel("image")).toEqual(SLOP_IMAGE);
	});

	it("falls back to the recommended sound model for one no provider lists", () => {
		expect(
			resolveModel("sfx", {
				provider: "openslop",
				model: "Eleven Text to Sound v2",
			}),
		).toEqual({ provider: "openslop", model: "Eleven Text to Sound v3" });
	});

	it("falls back to the recommended captions model for one no provider lists", () => {
		expect(
			resolveModel("stt", { provider: "openslop", model: "Scribe v2" }),
		).toEqual({ provider: "openslop", model: "Scribe v3" });
	});

	it("shows a saved v1 pick as v2.5 on the same provider", () => {
		for (const provider of ["openslop", "elevenlabs"] as const) {
			expect(
				resolveModel("music", { provider, model: "Eleven Music v1" }),
			).toEqual({ provider, model: "Eleven Music v2.5" });
		}
	});
});

describe("listModels", () => {
	it("flattens every provider's table, each row naming its provider", () => {
		const row = (ref: ModelRef) => ({
			...ref,
			...modelEntry("image", ref),
		});
		expect(listModels("image")).toEqual([
			row({ provider: "openslop", model: "Muse Image" }),
			row({ provider: "openslop", model: "Seedream 5 Lite" }),
			row({ provider: "openslop", model: "Grok Imagine 2.0" }),
			row({ provider: "openslop", model: "GPT Image 2.6 Sunburst" }),
			row({ provider: "runware", model: "Muse Image" }),
			row(SEEDREAM),
			row({ provider: "runware", model: "Grok Imagine 2.0" }),
			row({ provider: "runware", model: "GPT Image 2.6 Sunburst" }),
		]);
	});

	it("keeps the replaced v1 name out of listings", () => {
		expect(listModels("music").map(({ model }) => model)).not.toContain(
			"Eleven Music v1",
		);
	});

	it("keeps the replaced v1 name for the API schema", () => {
		expect(
			listModels("music", { includeReplaced: true }).map(({ model }) => model),
		).toContain("Eleven Music v1");
	});
});

describe("modalitiesFor", () => {
	it("names every type a provider has models for", () => {
		expect(modalitiesFor("runware").sort()).toEqual(["image", "video"]);
		expect(modalitiesFor("anthropic")).toEqual(["llm"]);
		expect(modalitiesFor("openslop")).toEqual([...CONNECTOR_TYPES]);
	});
});

describe("defaultModelFor", () => {
	it("defaults new projects to Claude Opus 5.5 on OpenSlop for text", () => {
		expect(defaultModelFor("llm")).toEqual({
			provider: "openslop",
			model: "Claude Opus 5.5",
		});
	});

	it("drops an old pick that put the level in the name, for the recommendation", () => {
		expect(
			defaultModelFor("llm", {
				project: {
					llm: { provider: "anthropic", model: "Claude Opus 5.5 (High)" },
				},
			}),
		).toEqual(DEFAULT_MODELS.llm);
	});

	it("takes the recommendation when no scope pins anything", () => {
		expect(defaultModelFor("image")).toEqual(SLOP_IMAGE);
	});

	it("takes the project's pick for that connector type", () => {
		expect(defaultModelFor("image", { project: { image: SEEDREAM } })).toEqual(
			SEEDREAM,
		);
	});

	it("takes the account's pick when the project pins nothing", () => {
		expect(defaultModelFor("image", { account: { image: SEEDREAM } })).toEqual(
			SEEDREAM,
		);
	});

	it("lets the project override the account", () => {
		expect(
			defaultModelFor("image", {
				project: { image: SLOP_IMAGE },
				account: { image: SEEDREAM },
			}),
		).toEqual(SLOP_IMAGE);
	});

	it("ignores a pick made for another connector type", () => {
		expect(
			defaultModelFor("image", { project: { video: DEFAULT_MODELS.video } }),
		).toEqual(SLOP_IMAGE);
	});

	// A project outlives the tables, so a retired pin must not reach a provider.
	it("falls back when the project pins a model the tables dropped", () => {
		expect(
			defaultModelFor("image", {
				project: { image: { provider: "openslop", model: "Retired v0" } },
			}),
		).toEqual(SLOP_IMAGE);
	});
});

describe("modelSourceFor", () => {
	it("reads as its own pick once it diverges from every scope", () => {
		expect(modelSourceFor("image", SEEDREAM)).toBe("element");
	});

	it("names the project when the project supplies it", () => {
		expect(
			modelSourceFor("image", SEEDREAM, {
				project: { image: SEEDREAM },
				account: { image: SLOP_IMAGE },
			}),
		).toBe("project");
	});

	it("names the account when only the account supplies it", () => {
		expect(
			modelSourceFor("image", SEEDREAM, { account: { image: SEEDREAM } }),
		).toBe("account");
	});

	it("names the recommendation when no scope pins anything", () => {
		expect(modelSourceFor("image", SLOP_IMAGE)).toBe("recommended");
	});

	it("ignores a scope pinning a model the tables dropped", () => {
		expect(
			modelSourceFor("image", SLOP_IMAGE, {
				project: { image: { provider: "openslop", model: "Retired v0" } },
			}),
		).toBe("recommended");
	});
});

describe("resolveDefaultModels", () => {
	it("answers for every connector type, so a creator never walks the chain", () => {
		expect(Object.keys(resolveDefaultModels()).sort()).toEqual(
			[...CONNECTOR_TYPES].sort(),
		);
	});

	it("resolves each type against the chain", () => {
		expect(
			resolveDefaultModels({ account: { image: SEEDREAM } }).image,
		).toEqual(SEEDREAM);
	});
});

describe("differsFromRecommended", () => {
	it("is false for a scope that pins nothing", () => {
		expect(differsFromRecommended({})).toBe(false);
	});

	// Picking the recommended model back is not a change to reset.
	it("is false when every pin is the recommendation", () => {
		expect(differsFromRecommended({ image: SLOP_IMAGE })).toBe(false);
	});

	it("is true once a pin names something else", () => {
		expect(differsFromRecommended({ image: SEEDREAM })).toBe(true);
	});

	// A dropped pin already resolves back to the default, so nothing is pinned.
	it("is false for a pin the tables dropped", () => {
		expect(
			differsFromRecommended({
				image: { provider: "openslop", model: "Retired v0" },
			}),
		).toBe(false);
	});

	it("ignores a key that is not a connector type", () => {
		expect(differsFromRecommended({ bogus: SEEDREAM })).toBe(false);
	});
});
