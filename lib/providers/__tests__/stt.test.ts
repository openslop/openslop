import { beforeEach, describe, expect, it, vi } from "vitest";
import { spyBundleStore } from "./_bundle-store";

const mockConvert = vi.fn();
const mockTranscribe = vi.fn();

vi.mock("@elevenlabs/elevenlabs-js", () => ({
	ElevenLabsClient: class {
		speechToText = { convert: mockConvert };
	},
}));

vi.mock("@cartesia/cartesia-js", () => ({
	default: class {
		stt = { transcribe: mockTranscribe };
	},
}));

import { toCaption } from "@/lib/captions/word-captions";
import type { TTSLanguage } from "@/lib/connectors/tts/enums";
import { CartesiaSTT } from "../stt/cartesia";
import { ElevenLabsSTT } from "../stt/elevenlabs";

const { upload } = spyBundleStore();
const MEDIA_URL = "https://assets.test/assets/video/clip.mp4";

const uploadedCaptions = () => {
	const [, , [file]] = upload.mock.calls[0];
	if (!("data" in file)) throw new Error("Captions were not written inline");
	return JSON.parse(String(file.data));
};

describe("ElevenLabsSTT", () => {
	const transcribe = (language?: TTSLanguage) =>
		new ElevenLabsSTT("key").generate({
			prompt: "",
			mediaUrl: MEDIA_URL,
			model: "scribe_v3",
			language,
		});

	it.each([
		["the language it is told", "hi", "hi"],
		["Tagalog as Filipino, the code Scribe knows", "tl", "fil"],
	] as const)("asks Scribe for %s", async (_case, language, code) => {
		mockConvert.mockResolvedValue({ audioDurationSecs: 1, words: [] });

		await transcribe(language);

		expect(mockConvert.mock.lastCall?.[0].languageCode).toBe(code);
	});

	it("leaves Scribe to detect the language when told none", async () => {
		mockConvert.mockResolvedValue({ audioDurationSecs: 1, words: [] });

		await transcribe();

		expect(mockConvert.mock.lastCall?.[0]).not.toHaveProperty(
			"languageCode",
			expect.anything(),
		);
	});

	it("keeps only spoken words, without the spacing Scribe times between them", async () => {
		mockConvert.mockResolvedValue({
			audioDurationSecs: 2,
			words: [
				{ text: "Hi", type: "word", start: 0, end: 0.4 },
				{ text: " ", type: "spacing", start: 0.4, end: 0.5 },
				{ text: "there,", type: "word", start: 0.5, end: 1 },
				{ text: "(laughs)", type: "audio_event", start: 1, end: 1.5 },
				{ text: "pal", type: "word", start: 1.5, end: 2 },
			],
		});

		await transcribe();

		expect(uploadedCaptions()).toEqual([
			toCaption("Hi", 0, 0.4),
			toCaption("there,", 0.5, 1),
			toCaption("pal", 1.5, 2),
		]);
	});

	it("asks Scribe v3 for word timings of the stored clip and bills batch Scribe's hourly rate", async () => {
		mockConvert.mockResolvedValue({ audioDurationSecs: 1800, words: [] });

		const { costUsd } = await transcribe();

		expect(mockConvert).toHaveBeenCalledWith({
			modelId: "scribe_v3",
			cloudStorageUrl: MEDIA_URL,
			timestampsGranularity: "word",
			tagAudioEvents: false,
		});
		expect(costUsd).toBeCloseTo(0.1);
	});

	it("fails when ElevenLabs reports no audio duration", async () => {
		mockConvert.mockResolvedValue({ words: [] });

		await expect(transcribe()).rejects.toThrow(
			"ElevenLabs reported no audio duration",
		);
	});
});

describe("CartesiaSTT", () => {
	beforeEach(() => {
		vi.stubGlobal(
			"fetch",
			vi.fn(() => Promise.resolve(new Response("audio"))),
		);
	});

	const transcribe = (language?: TTSLanguage) =>
		new CartesiaSTT("key").generate({
			prompt: "",
			mediaUrl: MEDIA_URL,
			model: "ink-whisper",
			language,
		});

	it("tells Ink the language spoken, so it transcribes rather than translates", async () => {
		mockTranscribe.mockResolvedValue({ duration: 1, words: [] });

		await transcribe("ja");

		expect(mockTranscribe.mock.lastCall?.[0]).toMatchObject({
			language: "ja",
		});
	});

	it("trims the space Ink leads some words with, and keeps words with none", async () => {
		mockTranscribe.mockResolvedValue({
			duration: 1,
			words: [
				{ word: " Hi", start: 0, end: 0.4 },
				{ word: " there", start: 0.5, end: 0.7 },
				{ word: "猫", start: 0.7, end: 0.85 },
				{ word: "は", start: 0.85, end: 1 },
			],
		});

		await transcribe();

		expect(uploadedCaptions()).toEqual([
			toCaption("Hi", 0, 0.4),
			toCaption("there", 0.5, 0.7),
			toCaption("猫", 0.7, 0.85),
			toCaption("は", 0.85, 1),
		]);
	});

	it("sends Ink the stored clip and asks for its word timings", async () => {
		mockTranscribe.mockResolvedValue({ duration: 1, words: [] });

		await transcribe();

		expect(fetch).toHaveBeenCalledWith(MEDIA_URL);
		const [request] = mockTranscribe.mock.calls[0];
		expect(request).toMatchObject({
			model: "ink-whisper",
			timestamp_granularities: ["word"],
		});
		expect(await request.file.text()).toBe("audio");
	});

	it("transcribes nothing when the clip fails to load", async () => {
		vi.mocked(fetch).mockResolvedValue(new Response("gone", { status: 404 }));

		await expect(transcribe()).rejects.toThrow(
			"Media to transcribe failed to load (404)",
		);
		expect(mockTranscribe).not.toHaveBeenCalled();
	});

	it("fails when Cartesia reports no audio duration", async () => {
		mockTranscribe.mockResolvedValue({ words: [] });

		await expect(transcribe()).rejects.toThrow(
			"Cartesia reported no audio duration",
		);
	});

	it("bills Ink by the seconds it transcribes", async () => {
		const billFor = async (duration: number) => {
			mockTranscribe.mockResolvedValue({ duration, words: [] });
			const { costUsd } = await transcribe();
			return costUsd;
		};

		const oneMinute = await billFor(60);

		expect(oneMinute).toBeGreaterThan(0);
		expect(await billFor(120)).toBeCloseTo(oneMinute * 2, 8);
	});
});
