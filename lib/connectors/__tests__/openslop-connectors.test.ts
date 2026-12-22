import { describe, expect, it, vi } from "vitest";
import { HttpMusicConnector } from "../music/connector";
import { HttpTTSConnector } from "../tts/connector";
import { mockGatewaySequence, mockGatewaySuccess } from "./_gateway-mock";
import { toCaption } from "@/lib/captions/word-captions";

const config = (model: string) =>
	({ model: { provider: "openslop", model }, projectId: "project-1" }) as const;

const TEST_ID = "test-id";

function mockAsset(type: string, result: Record<string, string>) {
	const bundleUrl = `/assets/${type}/openslop/${TEST_ID}`;
	mockGatewaySuccess({ id: TEST_ID, type, provider: "openslop", result });
	return bundleUrl;
}

describe("OpenSlop connectors (via gateways)", () => {
	it("Music: generate returns AssetResult with url", async () => {
		const bundleUrl = mockAsset("music", { audio: "output.mp3" });
		const result = await new HttpMusicConnector(
			config("Eleven Music v2.5"),
		).generate({
			prompt: "jazz",
		});
		expect(result.audioUrl).toBe(`${bundleUrl}/output.mp3`);
	});

	it("TTS: generate returns TTSResult with url", async () => {
		const bundleUrl = `/assets/tts/openslop/${TEST_ID}`;
		mockGatewaySequence([
			{ submitStatus: "pending" },
			{
				pollStatus: "completed",
				result: {
					id: TEST_ID,
					type: "tts",
					provider: "openslop",
					result: { audio: "output.wav", timestamps: "timestamps.json" },
				},
			},
			{ payload: [toCaption("hello", 0, 0.5)] },
		]);

		const result = await new HttpTTSConnector(config("Sonic 3.6")).generate({
			prompt: "hello",
			voiceId: "v1",
		});

		expect(result.audioUrl).toBe(`${bundleUrl}/output.wav`);
		expect(result.textTimestamps).toHaveLength(1);
		expect(result.textTimestamps[0].text).toBe("hello");
		expect(result.originalTextTimestamps).toEqual(result.textTimestamps);
	});

	it("TTS: searchVoices returns the voices the API found", async () => {
		vi.spyOn(globalThis, "fetch").mockResolvedValue(
			Response.json({
				voices: [
					{ id: "v1", name: "Voice 1", language: "en", description: "" },
				],
			}),
		);

		const c = new HttpTTSConnector(config("Sonic 3.6"));
		const voices = await c.searchVoices({ query: "test" });

		expect(voices).toHaveLength(1);
		expect(voices[0].id).toBe("v1");
	});
});
