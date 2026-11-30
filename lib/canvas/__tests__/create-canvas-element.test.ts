import { describe, expect, it } from "vitest";

import { createCanvasElement } from "../create-canvas-element";
import { ZERO_WIDTH_SPACE } from "../constants";
import { DEFAULT_MODELS } from "@/lib/connectors/models";
import { SFX_ATTRIBUTES } from "@/lib/connectors/sfx/attributes";
import { flatAttributes } from "@/lib/canvas/element-attributes";

const PINNED = { provider: "runware", model: "Seedream 5 Lite" } as const;
const CARTESIA = { provider: "cartesia", model: "Sonic 3.6" } as const;

describe("createCanvasElement", () => {
	it("caller-supplied attrs override defaults", () => {
		const node = createCanvasElement("sound", {
			attrs: { loops: "3" },
		});
		expect(flatAttributes(node).loops).toBe("3");
	});

	it("merges defaults under caller attrs (caller wins, defaults fill gaps)", () => {
		const node = createCanvasElement("sound", {
			attrs: { trimStart: "2" },
		});
		expect(flatAttributes(node)).toMatchObject({
			loops: "1",
			trimStart: "2",
		});
	});

	it("drops an attribute the type does not offer", () => {
		const node = createCanvasElement("sound", {
			attrs: { effect: "thunder" },
		});
		expect(flatAttributes(node)).toEqual({
			...SFX_ATTRIBUTES.defaultAttributes,
			...DEFAULT_MODELS.sfx,
		});
	});

	it("takes the recommended model, provider and name", () => {
		const node = createCanvasElement("sound");
		expect(flatAttributes(node)).toMatchObject(DEFAULT_MODELS.sfx);
	});

	it("takes the model the project configured for the connector type", () => {
		const pinned = {
			provider: "elevenlabs",
			model: "Eleven Text to Sound v3",
		} as const;
		const node = createCanvasElement("sound", {
			defaultModels: { sfx: pinned },
		});
		expect(flatAttributes(node)).toMatchObject(pinned);
	});

	// A project can name a model that has since been retired.
	it("falls back to the recommendation when the project names an unknown model", () => {
		const node = createCanvasElement("sound", {
			defaultModels: { sfx: { provider: "openslop", model: "Retired v0" } },
		});
		expect(flatAttributes(node)).toMatchObject(DEFAULT_MODELS.sfx);
	});

	it("gives speech no model of its own, since it speaks on its voice's", () => {
		const node = createCanvasElement("speech", {
			defaultModels: { tts: { provider: "cartesia", model: "Sonic 3.6" } },
		});
		expect(flatAttributes(node)).not.toHaveProperty("provider");
		expect(flatAttributes(node)).not.toHaveProperty("model");
	});

	it("still gives every type that owns a model its default", () => {
		const pinned = { provider: "runware", model: "Seedream 5 Lite" } as const;
		const node = createCanvasElement("image", {
			defaultModels: { image: pinned },
		});
		expect(flatAttributes(node)).toMatchObject(pinned);
	});

	it("keeps a caller-supplied model over the project's", () => {
		const node = createCanvasElement("image", {
			attrs: { provider: "runware", model: "Seedream 5 Lite" },
			defaultModels: { image: { provider: "openslop", model: "Retired v0" } },
		});
		expect(flatAttributes(node)).toMatchObject({
			provider: "runware",
			model: "Seedream 5 Lite",
		});
	});

	// A name is only meaningful on its own provider.
	it("falls back to the recommendation when the caller pairs a model with the wrong provider", () => {
		const node = createCanvasElement("image", {
			attrs: { provider: "openslop", model: "Seedream 5 Lite" },
		});
		expect(flatAttributes(node)).toMatchObject(DEFAULT_MODELS.image);
	});

	it("falls back to the recommendation when the caller names an unknown model", () => {
		const node = createCanvasElement("image", {
			attrs: DEFAULT_MODELS.video,
		});
		expect(flatAttributes(node)).toMatchObject(DEFAULT_MODELS.image);
	});

	it("preserves provided id", () => {
		const node = createCanvasElement("image", { id: "abc" });
		expect(node.id).toBe("abc");
	});

	it("generates a fresh id when none provided", () => {
		const node = createCanvasElement("image");
		expect(node.id).toBeTruthy();
		expect(typeof node.id).toBe("string");
	});

	it("creates [ZWSP, text] leaves holding only an id and the text as given", () => {
		const node = createCanvasElement("speech", {
			text: "  hello  ",
		});
		expect(node.children).toEqual([
			{ id: expect.any(String), text: ZERO_WIDTH_SPACE },
			{ id: expect.any(String), text: "  hello  " },
		]);
	});

	it("defaults text child to empty string", () => {
		const node = createCanvasElement("speech");
		expect(node.children[1]).toMatchObject({ text: "" });
	});

	it.each([
		["asset_avatar", { image: PINNED }, PINNED],
		["asset_avatar", {}, DEFAULT_MODELS.image],
		["asset_voice", { voice: CARTESIA }, CARTESIA],
		["asset_voice", {}, DEFAULT_MODELS.voice],
	] as const)(
		"puts a new %s on the default model %o, or the recommended one",
		(type, defaultModels, model) => {
			const node = createCanvasElement(type, {
				attrs: { name: "Mia" },
				defaultModels,
			});
			expect(flatAttributes(node)).toMatchObject({ name: "Mia", ...model });
		},
	);

	it("leaves a style on no model, whatever the default", () => {
		const node = createCanvasElement("asset_style", {
			defaultModels: { image: PINNED },
		});
		expect(flatAttributes(node)).toEqual({});
	});

	it("defaults video, music, and speech to max volume (10), while sound sits at 5", () => {
		expect(flatAttributes(createCanvasElement("video")).volume).toBe("10");
		expect(flatAttributes(createCanvasElement("music")).volume).toBe("10");
		expect(flatAttributes(createCanvasElement("speech")).volume).toBe("10");
		expect(flatAttributes(createCanvasElement("sound")).volume).toBe("5");
	});
});
