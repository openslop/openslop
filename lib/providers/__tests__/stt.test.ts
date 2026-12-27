import { beforeEach, describe, expect, it, vi } from "vitest";
import { spyBundleStore } from "./_bundle-store";
import { wav } from "./_wav";

const mockConvert = vi.fn();
const mockTranscribe = vi.fn();
const mockFalRun = vi.hoisted(() => vi.fn());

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

vi.mock("../fal", () => ({ falRun: mockFalRun }));

import * as mb from "mediabunny";
import { toCaption } from "@/lib/captions/word-captions";
import { openAudio } from "../audio-containers";
import { audioDurationSec } from "../audio-duration";
import { CartesiaSTT } from "../stt/cartesia";
import { ElevenLabsSTT } from "../stt/elevenlabs";
import { FalSTT } from "../stt/fal";

const { upload } = spyBundleStore();
const MEDIA_URL = "https://assets.test/assets/video/clip.mp4";

const uploadedCaptions = () => {
	const [, , [file]] = upload.mock.calls[0];
	if (!("data" in file)) throw new Error("Captions were not written inline");
	return JSON.parse(String(file.data));
};

describe("ElevenLabsSTT", () => {
	const transcribe = () =>
		new ElevenLabsSTT("key").generate({
			prompt: "",
			mediaUrl: MEDIA_URL,
			model: "scribe_v3",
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

	const transcribe = () =>
		new CartesiaSTT("key").generate({
			prompt: "",
			mediaUrl: MEDIA_URL,
			model: "ink-whisper",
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

/** A clip whose sound is the audio's, starting `seconds` in. */
async function startingAt(seconds: number, audio: ArrayBuffer) {
	const input = openAudio(mb, audio);
	const track = await input.getPrimaryAudioTrack();
	if (!track) throw new Error("No audio to delay");
	const source = new mb.EncodedAudioPacketSource("pcm-s16");
	const target = new mb.BufferTarget();
	const output = new mb.Output({ format: new mb.MovOutputFormat(), target });
	output.addAudioTrack(source);
	await output.start();
	const decoderConfig = (await track.getDecoderConfig()) ?? undefined;
	for await (const packet of new mb.EncodedPacketSink(track).packets())
		await source.add(packet.clone({ timestamp: packet.timestamp + seconds }), {
			decoderConfig,
		});
	await output.finalize();
	return target.buffer;
}

describe("FalSTT", () => {
	const SCRIBE = "fal-ai/elevenlabs/speech-to-text/scribe-v2";

	const serveClip = (response: () => Response) =>
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => response()),
		);

	beforeEach(() => {
		mockFalRun.mockReset().mockResolvedValue({ words: [] });
		serveClip(() => new Response(wav(3)));
	});

	const transcribe = () =>
		new FalSTT("fal-key").generate({
			prompt: "",
			mediaUrl: MEDIA_URL,
			model: SCRIBE,
		});

	it("sends fal's Scribe the clip's sound, since it takes no video", async () => {
		await transcribe();

		expect(mockFalRun).toHaveBeenCalledWith("fal-key", SCRIBE, {
			audio_url: expect.any(File),
			tag_audio_events: false,
			diarize: false,
		});
		const sound: File = mockFalRun.mock.calls[0]?.[2].audio_url;
		expect(sound.name).toBe("sound.m4a");
		expect(await audioDurationSec(await sound.arrayBuffer())).toBeCloseTo(3);
	});

	it("keeps only timed spoken words, as ElevenLabs's Scribe does", async () => {
		mockFalRun.mockResolvedValue({
			words: [
				{ text: "Hi", type: "word", start: 0, end: 0.4 },
				{ text: " ", type: "spacing", start: 0.4, end: 0.5 },
				{ text: "there,", type: "word", start: 0.5, end: 1 },
				{ text: "(laughs)", type: "audio_event", start: 1, end: 1.5 },
				{ text: "um", type: "word", start: null, end: null },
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

	it("times words in the clip, not in its sound, when the sound starts late", async () => {
		const clip = await startingAt(1, wav(3));
		serveClip(() => new Response(clip));
		mockFalRun.mockResolvedValue({
			words: [{ text: "Hi", type: "word", start: 0.5, end: 1 }],
		});

		await transcribe();

		expect(uploadedCaptions()).toEqual([toCaption("Hi", 1.5, 2)]);
	});

	it("bills fal's per-minute rate for the clip's length", async () => {
		const billFor = async (durationSec: number) => {
			serveClip(() => new Response(wav(durationSec)));
			const { costUsd } = await transcribe();
			return costUsd;
		};

		const oneMinute = await billFor(60);

		expect(oneMinute).toBeGreaterThan(0);
		expect(await billFor(120)).toBeCloseTo(oneMinute * 2, 8);
	});

	it("fails before asking fal when the clip can't be read", async () => {
		serveClip(() => new Response("not media"));

		await expect(transcribe()).rejects.toThrow();
		expect(mockFalRun).not.toHaveBeenCalled();
	});
});
