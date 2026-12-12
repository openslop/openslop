import { describe, expect, it } from "vitest";
import { createConnector, resolveAttributeSchema } from "../factory";
import { DEFAULT_MODELS } from "../models";
import { CONTENT_TYPES, ownsModel } from "@/lib/canvas/types";
import { keysOf } from "@/lib/utils";
import { ASSET_CONNECTOR_TYPES } from "../types";
import { mockGatewaySequence } from "./_gateway-mock";

describe("createConnector", () => {
	it("creates all connector types, each reporting the type it was registered under", () => {
		for (const type of ASSET_CONNECTOR_TYPES) {
			const connector = createConnector(
				type,
				DEFAULT_MODELS[type],
				"project-1",
			);
			expect(connector.type).toBe(type);
		}
	});

	it.each([
		["image", "/api/v1/image"],
		["video", "/api/v1/video"],
		["music", "/api/v1/music"],
		["sfx", "/api/v1/sfx"],
		["tts", "/api/v1/tts"],
		["stt", "/api/v1/stt"],
	] as const)("sends a %s generation to its own route", async (type, route) => {
		const fetch = mockGatewaySequence([
			{ submitStatus: "pending" },
			{ pollStatus: "failed", error: "stopped after the submission" },
		]);

		await expect(
			createConnector(type, DEFAULT_MODELS[type], "project-1").generate({
				prompt: "a cat",
			}),
		).rejects.toThrow("stopped after the submission");
		expect(fetch.mock.calls[0]?.[0]).toBe(route);
	});
});

describe("resolveAttributeSchema", () => {
	it("carries the model pair exactly on the content types that own a model", () => {
		for (const type of keysOf(CONTENT_TYPES)) {
			const { connector } = CONTENT_TYPES[type];
			const { keys } = resolveAttributeSchema(
				connector,
				DEFAULT_MODELS[connector],
			);
			expect(keys.includes("provider")).toBe(ownsModel(type));
			expect(keys.includes("model")).toBe(ownsModel(type));
		}
	});
});
