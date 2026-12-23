import { describe, expect, it } from "vitest";
import {
	createConnector,
	createElementConnector,
	resolveAttributeSchema,
} from "../factory";
import { DEFAULT_MODELS } from "../models";
import { DEFAULT_CONNECTOR_REGISTRY } from "../registry";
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

	it.each(ASSET_CONNECTOR_TYPES)(
		"sends a %s generation to its own route",
		async (type) => {
			const fetch = mockGatewaySequence([
				{ submitStatus: "pending" },
				{ pollStatus: "failed", error: "stopped after the submission" },
			]);

			await expect(
				createConnector(type, DEFAULT_MODELS[type], "project-1").generate({
					prompt: "a cat",
				}),
			).rejects.toThrow("stopped after the submission");
			expect(fetch.mock.calls[0]?.[0]).toBe(`/api/v1/${type}`);
		},
	);
});

describe("a voice asset", () => {
	it("finds a voice on the speech connector rather than speaking a line", async () => {
		const fetch = mockGatewaySequence([
			{ payload: { preview: { url: "https://assets/v.wav", durationSec: 3 } } },
		]);

		await expect(
			createElementConnector({
				elementType: "asset_voice",
				connectorType: "speech",
				model: DEFAULT_MODELS.speech,
				projectId: "project-1",
				config: DEFAULT_CONNECTOR_REGISTRY.asset_voice,
			}).generate({ prompt: "", ...{ pickedVoiceId: "v1" } }),
		).resolves.toMatchObject({ voiceId: "v1" });
		expect(String(fetch.mock.calls[0]?.[0])).toContain(
			"/api/v1/speech/voices/preview",
		);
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
