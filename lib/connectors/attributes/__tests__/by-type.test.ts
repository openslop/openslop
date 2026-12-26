import includes from "lodash/includes";
import { describe, expect, it } from "vitest";
import { CONTENT_TYPES, ownsModel } from "@/lib/canvas/types";
import { DEFAULT_MODELS, listModels } from "@/lib/connectors/models";
import { ASSET_CONNECTOR_TYPES, MODEL_REF_KEYS } from "@/lib/connectors/types";
import { keysOf } from "@/lib/utils";
import { resolveAttributeSchema } from "../by-type";

describe.each(ASSET_CONNECTOR_TYPES)("the %s catalog", (type) => {
	it("shares its base attributes across every model", () => {
		const [first, ...rest] = listModels(type).map((model) =>
			resolveAttributeSchema(type, model).baseDefs.filter(
				({ key }) => !includes(MODEL_REF_KEYS, key),
			),
		);
		for (const defs of rest) expect(defs).toEqual(first);
	});
});

describe("resolveAttributeSchema", () => {
	it("carries the model pair exactly on the content types that own a model", () => {
		for (const type of keysOf(CONTENT_TYPES)) {
			const { keys } = resolveAttributeSchema(type, DEFAULT_MODELS[type]);
			expect(keys.includes("provider")).toBe(ownsModel(type));
			expect(keys.includes("model")).toBe(ownsModel(type));
		}
	});
});
