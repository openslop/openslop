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
			...DEFAULT_MODELS.sound,
		});
	});

	it("takes the model the project configured for the connector type", () => {
		const pinned = {
			provider: "elevenlabs",
			model: "Eleven Text to Sound v3",
		} as const;
		const node = createCanvasElement("sound", {
			defaultModels: { sound: pinned },
		});
		expect(flatAttributes(node)).toMatchObject(pinned);
	});

	// A project can name a model that has since been retired.
	it("falls back to the recommendation when the project names an unknown model", () => {
		const node = createCanvasElement("sound", {
			defaultModels: { sound: { provider: "openslop", model: "Retired v0" } },
		});
		expect(flatAttributes(node)).toMatchObject(DEFAULT_MODELS.sound);
	});

	it("gives speech no model of its own, since it speaks on its voice's", () => {
		const node = createCanvasElement("speech", {
			defaultModels: { speech: CARTESIA },
		});
		expect(flatAttributes(node)).not.toHaveProperty("provider");
		expect(flatAttributes(node)).not.toHaveProperty("model");
	});

	it("still gives every type that owns a model its default", () => {
		const node = createCanvasElement("image", {
			defaultModels: { image: PINNED },
		});
		expect(flatAttributes(node)).toMatchObject(PINNED);
	});

	it("keeps a caller-supplied model over the project's", () => {
		const node = createCanvasElement("image", {
			attrs: PINNED,
			defaultModels: { image: { provider: "openslop", model: "Retired v0" } },
		});
		expect(flatAttributes(node)).toMatchObject(PINNED);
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

	it("gives each new element an id of its own", () => {
		const first = createCanvasElement("image");
		const second = createCanvasElement("image");
		expect(second.id).not.toBe(first.id);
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
		["asset_voice", { speech: CARTESIA }, CARTESIA],
		["asset_voice", {}, DEFAULT_MODELS.speech],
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
});
