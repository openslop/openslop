import { describe, expect, it, vi } from "vitest";
import { TOGGLE_OFF, TOGGLE_ON } from "@/lib/canvas/types";

const mockCompose = vi.fn();

vi.mock("@elevenlabs/elevenlabs-js", () => ({
	ElevenLabsClient: class {
		music = { compose: mockCompose };
	},
}));

import { ELEVENLABS_OUTPUT_FORMAT } from "../elevenlabs";
import { ElevenLabsMusic } from "../music/elevenlabs";
import { spyBundleStore } from "./_bundle-store";

function mockReadableStream(data: Uint8Array) {
	return new ReadableStream<Uint8Array>({
		start(controller) {
			controller.enqueue(data);
			controller.close();
		},
	});
}

const MODEL = "music_v2_5";

describe("ElevenLabsMusic", () => {
	spyBundleStore();

	it("omits musicLengthMs and computes duration from buffer when no duration provided", async () => {
		// 16000 bytes at 128 kbps CBR mp3 = 1 second
		const audio = new Uint8Array(16000);
		mockCompose.mockResolvedValue(mockReadableStream(audio));

		const provider = new ElevenLabsMusic("test-key");
		const result = await provider.generate({ prompt: "jazz", model: MODEL });

		expect(result.output.result.audio).toBe("output.mp3");
		expect(result.output.metadata?.durationSec).toBe(1);
		expect(mockCompose).toHaveBeenCalledWith({
			prompt: "jazz",
			musicLengthMs: undefined,
			modelId: MODEL,
			outputFormat: ELEVENLABS_OUTPUT_FORMAT,
			forceInstrumental: true,
		});
	});

	it("passes custom duration", async () => {
		mockCompose.mockResolvedValue(mockReadableStream(new Uint8Array([0])));

		const provider = new ElevenLabsMusic("test-key");
		await provider.generate({
			prompt: "rock",
			durationSeconds: 60,
			model: MODEL,
		});

		expect(mockCompose).toHaveBeenCalledWith(
			expect.objectContaining({ musicLengthMs: 60000 }),
		);
	});

	it.each([
		["unset", undefined],
		["off", TOGGLE_OFF],
	])("composes an instrumental with lyrics %s", async (_label, lyrics) => {
		mockCompose.mockResolvedValue(mockReadableStream(new Uint8Array([0])));

		await new ElevenLabsMusic("test-key").generate({
			prompt: "lofi beats",
			model: MODEL,
			lyrics,
		});

		expect(mockCompose).toHaveBeenCalledWith(
			expect.objectContaining({ forceInstrumental: true }),
		);
	});

	it("lets the model sing with lyrics on", async () => {
		mockCompose.mockResolvedValue(mockReadableStream(new Uint8Array([0])));

		await new ElevenLabsMusic("test-key").generate({
			prompt: "a ballad about the sea",
			model: MODEL,
			lyrics: TOGGLE_ON,
		});

		expect(mockCompose).toHaveBeenCalledWith(
			expect.objectContaining({ forceInstrumental: false }),
		);
	});

	it("bills a track by its length", async () => {
		const billFor = async (seconds: number) => {
			const at128Kbps = new Uint8Array(seconds * 16_000);
			mockCompose.mockResolvedValue(mockReadableStream(at128Kbps));
			const { costUsd } = await new ElevenLabsMusic("test-key").generate({
				prompt: "jazz",
				model: MODEL,
			});
			return costUsd;
		};

		const oneMinute = await billFor(60);

		expect(oneMinute).toBeGreaterThan(0);
		expect(await billFor(120)).toBeCloseTo(oneMinute * 2, 8);
	});
});
