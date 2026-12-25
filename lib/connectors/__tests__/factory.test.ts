import { describe, expect, it } from "vitest";
import { createConnector } from "../factory";
import { DEFAULT_MODELS } from "../models";
import { DEFAULT_CONNECTOR_REGISTRY } from "../registry";
import { ASSET_CONNECTOR_TYPES } from "../types";
import { mockGatewaySequence, mockGatewaySuccess } from "./_gateway-mock";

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

	it.each([
		{ type: "image", file: "image", url: "imageUrl" },
		{ type: "sound", file: "audio", url: "audioUrl" },
		{ type: "music", file: "audio", url: "audioUrl" },
	] as const)("reads the $file file of a $type result", async (c) => {
		mockGatewaySuccess({
			id: "test-id",
			type: c.type,
			provider: "openslop",
			result: { [c.file]: "output" },
		});

		await expect(
			createConnector(c.type, DEFAULT_MODELS[c.type], "project-1").generate({
				prompt: "a cat",
			}),
		).resolves.toMatchObject({
			[c.url]: `/assets/${c.type}/openslop/test-id/output`,
		});
	});
});

describe("a voice asset", () => {
	it("finds a voice on the speech connector rather than speaking a line", async () => {
		const fetch = mockGatewaySequence([
			{ payload: { preview: { url: "https://assets/v.wav", durationSec: 3 } } },
		]);

		await expect(
			createConnector(
				"speech",
				DEFAULT_MODELS.speech,
				"project-1",
				DEFAULT_CONNECTOR_REGISTRY.asset_voice,
			).generate({ prompt: "", ...{ pickedVoiceId: "v1" } }),
		).resolves.toMatchObject({ voiceId: "v1" });
		expect(String(fetch.mock.calls[0]?.[0])).toContain(
			"/api/v1/speech/voices/preview",
		);
	});
});
