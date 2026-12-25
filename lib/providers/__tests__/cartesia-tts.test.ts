import { describe, expect, it, vi } from "vitest";

const mockClose = vi.fn();
const mockGenerate = vi.fn();
const mockConnect = vi.fn();
const mockGet = vi.fn();
const mockEmbed = vi.fn();
const mockEmbedMany = vi.fn();

const { MockNotFoundError } = vi.hoisted(() => ({
	MockNotFoundError: class extends Error {},
}));

vi.mock("@cartesia/cartesia-js", () => ({
	default: class {
		static NotFoundError = MockNotFoundError;
		tts = {
			websocket: vi.fn().mockResolvedValue({
				connect: mockConnect,
				generate: mockGenerate,
				close: mockClose,
			}),
		};
		get = mockGet;
	},
}));

vi.mock("ai", () => ({
	embed: (...args: unknown[]) => mockEmbed(...args),
	embedMany: (...args: unknown[]) => mockEmbedMany(...args),
	cosineSimilarity: (a: number[], b: number[]) =>
		a.reduce((s, x, i) => s + x * b[i], 0),
}));

vi.mock("@ai-sdk/openai", () => ({
	openai: { embedding: () => ({}) },
}));

import type Cartesia from "@cartesia/cartesia-js";
import { CartesiaTTS, collectVoices } from "../tts/cartesia";
import { spyBundleStore } from "./_bundle-store";

/** pcm_f32le @ 44.1kHz mono: 4 bytes per sample. */
const PCM_BYTES_PER_SEC = 44100 * 4;
const pcmChunk = (seconds: number) =>
	Buffer.alloc(seconds * PCM_BYTES_PER_SEC, 1);

const streamOf = (responses: object[]) => ({
	[Symbol.asyncIterator]: async function* () {
		yield* responses;
	},
});

const makeVoices = (count: number, offset = 0) =>
	Array.from({ length: count }, (_, i) => ({
		id: `v${offset + i}`,
		name: `Voice ${offset + i}`,
		language: "en",
		gender: "feminine",
		description: "voice",
		preview_file_url: null,
	}));

function makePage(data: object[], more = false) {
	return { data, has_more: more, next_page: more ? "cursor" : null };
}

const stubClient = { get: mockGet } as unknown as Cartesia;

describe("collectVoices", () => {
	it("paginates past 100 using next_page cursor", async () => {
		mockGet
			.mockResolvedValueOnce({
				data: makeVoices(100),
				has_more: true,
				next_page: "cur1",
			})
			.mockResolvedValueOnce({
				data: makeVoices(100, 100),
				has_more: true,
				next_page: "cur2",
			})
			.mockResolvedValueOnce({
				data: makeVoices(50, 200),
				has_more: false,
				next_page: null,
			});

		const voices = await collectVoices(stubClient, {}, 250);

		expect(voices).toHaveLength(250);
		expect(voices[0].id).toBe("v0");
		expect(voices[249].id).toBe("v249");
		expect(mockGet).toHaveBeenCalledTimes(3);
		expect(mockGet).toHaveBeenNthCalledWith(
			2,
			"/voices",
			expect.objectContaining({
				query: expect.objectContaining({ starting_after: "cur1" }),
			}),
		);
		expect(mockGet).toHaveBeenNthCalledWith(
			3,
			"/voices",
			expect.objectContaining({
				query: expect.objectContaining({ starting_after: "cur2" }),
			}),
		);
	});

	it("stops at the limit even when has_more is true", async () => {
		mockGet.mockResolvedValue({
			data: makeVoices(100),
			has_more: true,
			next_page: "cur1",
		});

		const voices = await collectVoices(stubClient, {}, 100);

		expect(voices).toHaveLength(100);
		expect(mockGet).toHaveBeenCalledTimes(1);
	});

	it("stops when has_more becomes false mid-pagination", async () => {
		mockGet
			.mockResolvedValueOnce({
				data: makeVoices(100),
				has_more: true,
				next_page: "cur1",
			})
			.mockResolvedValueOnce({
				data: makeVoices(40, 100),
				has_more: false,
				next_page: null,
			});

		const voices = await collectVoices(stubClient, {}, 250);

		expect(voices).toHaveLength(140);
		expect(mockGet).toHaveBeenCalledTimes(2);
	});

	it("passes filter params through on every page request", async () => {
		mockGet
			.mockResolvedValueOnce({
				data: makeVoices(100),
				has_more: true,
				next_page: "cur1",
			})
			.mockResolvedValueOnce({
				data: makeVoices(10, 100),
				has_more: false,
				next_page: null,
			});

		const params = {
			q: "warm",
			gender: "feminine" as const,
			language: "en",
			expand: ["preview_file_url" as const],
		};
		await collectVoices(stubClient, params, 250);

		for (const [, options] of mockGet.mock.calls) {
			expect(options.query).toMatchObject(params);
		}
	});
});

const MODEL = "sonic-3.6";

describe("CartesiaTTS", () => {
	const { upload } = spyBundleStore();

	describe("generate", () => {
		it("collects audio chunks and text timestamps", async () => {
			mockGenerate.mockReturnValue(
				streamOf([
					{ type: "chunk", audio: Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]) },
					{
						type: "timestamps",
						word_timestamps: {
							words: ["hello", "world"],
							start: [0.0, 0.5],
							end: [0.4, 0.9],
						},
					},
					{ type: "done", done: true },
				]),
			);

			const provider = new CartesiaTTS("test-key");
			const result = await provider.generate({
				prompt: "hello world",
				voiceId: "voice-1",
				model: MODEL,
			});

			expect(result.output.result.audio).toBe("output.wav");
			expect(result.output.result.timestamps).toBe("timestamps.json");
			const [, , files] = upload.mock.calls[0];
			const timestamps = files.find((f) => f.key === "timestamps");
			if (!timestamps || !("data" in timestamps))
				throw new Error("Captions were not written inline");
			expect(JSON.parse(String(timestamps.data))).toEqual([
				{
					text: "hello",
					startMs: 0,
					endMs: 400,
					timestampMs: null,
					confidence: null,
				},
				{
					text: "world",
					startMs: 500,
					endMs: 900,
					timestampMs: null,
					confidence: null,
				},
			]);
			expect(mockConnect).toHaveBeenCalled();
			expect(mockClose).toHaveBeenCalled();
		});

		it("speaks the line in the voice it was given, timing each word", async () => {
			mockGenerate.mockReturnValue(
				streamOf([
					{ type: "chunk", audio: pcmChunk(1) },
					{ type: "done", done: true },
				]),
			);

			await new CartesiaTTS("test-key").generate({
				prompt: "Once upon a time",
				voiceId: "voice-red",
				model: MODEL,
			});

			expect(mockGenerate).toHaveBeenCalledWith(
				expect.objectContaining({
					transcript: "Once upon a time",
					voice: { mode: "id", id: "voice-red" },
					add_timestamps: true,
				}),
			);
		});

		it("prices speech by the characters sent, as Cartesia bills it", async () => {
			mockGenerate.mockReturnValue(
				streamOf([
					{ type: "chunk", audio: Buffer.from([1, 2, 3, 4]) },
					{ type: "done", done: true },
				]),
			);

			const { costUsd } = await new CartesiaTTS("test-key").generate({
				prompt: "x".repeat(8000),
				voiceId: "voice-1",
				model: MODEL,
			});

			expect(costUsd).toBeCloseTo(0.299);
		});

		it("stores the streamed chunks as one WAV file, then a second of silence", async () => {
			mockGenerate.mockReturnValue(
				streamOf([
					{ type: "chunk", audio: Buffer.from([1, 2, 3, 4]) },
					{ type: "chunk", audio: Buffer.from([5, 6, 7, 8]) },
					{ type: "done", done: true },
				]),
			);

			await new CartesiaTTS("test-key").generate({
				prompt: "hello world",
				voiceId: "voice-1",
				model: MODEL,
			});

			const [, , files] = upload.mock.calls[0];
			const audio = files.find((file) => file.key === "audio");
			if (!audio || !("data" in audio) || !Buffer.isBuffer(audio.data))
				throw new Error("Expected the audio file to carry its bytes");
			expect(audio.contentType).toBe("audio/wav");
			expect(audio.data.toString("latin1", 0, 4)).toBe("RIFF");
			expect([...audio.data.subarray(44, 52)]).toEqual([
				1, 2, 3, 4, 5, 6, 7, 8,
			]);
			const tail = audio.data.subarray(52);
			expect(tail.length).toBe(PCM_BYTES_PER_SEC);
			expect(tail.every((byte) => byte === 0)).toBe(true);
		});

		it("reports duration from the audio length, not the last word timestamp", async () => {
			mockGenerate.mockReturnValue(
				streamOf([
					{ type: "chunk", audio: pcmChunk(2) },
					{
						type: "timestamps",
						word_timestamps: {
							words: ["hello"],
							start: [0.0],
							end: [0.4],
						},
					},
					{ type: "done", done: true },
				]),
			);

			const provider = new CartesiaTTS("test-key");
			const result = await provider.generate({
				prompt: "hello",
				voiceId: "voice-1",
				model: MODEL,
			});

			expect(result.output.metadata?.durationSec).toBe(3);
		});

		it("captions every word of a line timed over several messages", async () => {
			mockGenerate.mockReturnValue(
				streamOf([
					{ type: "chunk", audio: pcmChunk(1) },
					{
						type: "timestamps",
						word_timestamps: { words: ["hello"], start: [0], end: [0.4] },
					},
					{
						type: "timestamps",
						word_timestamps: { words: ["world"], start: [0.5], end: [0.9] },
					},
					{ type: "done", done: true },
				]),
			);

			await new CartesiaTTS("test-key").generate({
				prompt: "hello world",
				voiceId: "voice-1",
				model: MODEL,
			});

			const [, , files] = upload.mock.calls[0];
			const timestamps = files.find((file) => file.key === "timestamps");
			if (!timestamps || !("data" in timestamps))
				throw new Error("Captions were not written inline");
			expect(JSON.parse(String(timestamps.data))).toMatchObject([
				{ text: "hello", startMs: 0, endMs: 400 },
				{ text: "world", startMs: 500, endMs: 900 },
			]);
		});

		it("throws when the stream yields no audio", async () => {
			mockGenerate.mockReturnValue(streamOf([{ type: "done", done: true }]));

			const provider = new CartesiaTTS("test-key");
			await expect(
				provider.generate({
					prompt: "hello",
					voiceId: "voice-1",
					model: MODEL,
				}),
			).rejects.toThrow("Cartesia returned no audio for voice voice-1");
			expect(mockClose).toHaveBeenCalled();
		});

		it("passes the model", async () => {
			mockGenerate.mockReturnValue(
				streamOf([
					{ type: "chunk", audio: pcmChunk(1) },
					{ type: "done", done: true },
				]),
			);

			const provider = new CartesiaTTS("test-key");
			await provider.generate({ prompt: "test", voiceId: "v1", model: MODEL });

			expect(mockGenerate).toHaveBeenCalledWith(
				expect.objectContaining({ model_id: MODEL }),
			);
		});

		it("refuses a model it has no price for before calling Cartesia", async () => {
			const provider = new CartesiaTTS("test-key");

			await expect(
				provider.generate({ prompt: "test", voiceId: "v1", model: "sonic-4" }),
			).rejects.toThrow('No model has the id "sonic-4"');
			expect(mockGenerate).not.toHaveBeenCalled();
		});

		it("forwards emotion controls to Cartesia", async () => {
			mockGenerate.mockReturnValue(
				streamOf([
					{ type: "chunk", audio: pcmChunk(1) },
					{ type: "done", done: true },
				]),
			);

			const provider = new CartesiaTTS("test-key");
			await provider.generate({
				prompt: "test",
				voiceId: "v1",
				model: MODEL,
				emotion: "excited",
			});

			expect(mockGenerate).toHaveBeenCalledWith(
				expect.objectContaining({
					generation_config: expect.objectContaining({ emotion: "excited" }),
				}),
			);
		});

		it("speaks slower or faster at the speed the line asks for", async () => {
			const speedSent = async (speed?: "slow" | "fast") => {
				mockGenerate.mockReturnValue(
					streamOf([
						{ type: "chunk", audio: pcmChunk(1) },
						{ type: "done", done: true },
					]),
				);
				await new CartesiaTTS("test-key").generate({
					prompt: "test",
					voiceId: "v1",
					model: MODEL,
					speed,
				});
				return mockGenerate.mock.lastCall?.[0].generation_config.speed;
			};

			const unset = await speedSent();

			expect(await speedSent("slow")).toBeLessThan(unset);
			expect(await speedSent("fast")).toBeGreaterThan(unset);
		});

		it("says why Cartesia refused a line", async () => {
			mockGenerate.mockReturnValue(
				streamOf([{ type: "error", error: "Out of credits", done: true }]),
			);

			await expect(
				new CartesiaTTS("test-key").generate({
					prompt: "test",
					voiceId: "v1",
					model: MODEL,
				}),
			).rejects.toThrow("Cartesia: Out of credits");
		});

		it("closes websocket on error", async () => {
			mockGenerate.mockReturnValue({
				[Symbol.asyncIterator]: async function* () {
					throw new Error("ws error");
				},
			});

			const provider = new CartesiaTTS("test-key");
			await expect(
				provider.generate({ prompt: "test", voiceId: "v1", model: MODEL }),
			).rejects.toThrow("ws error");
			expect(mockClose).toHaveBeenCalled();
		});
	});

	describe("getVoice", () => {
		it("looks a voice up by id, with its preview", async () => {
			mockGet.mockResolvedValue({
				id: "v-sol",
				name: "Sol",
				language: "en",
				gender: "masculine",
				description: "Bright",
				preview_file_url: "https://files.cartesia.ai/sol.mp3",
			});

			const voice = await new CartesiaTTS("test-key").getVoice("v-sol");

			expect(voice).toEqual({
				id: "v-sol",
				name: "Sol",
				language: "en",
				gender: "masculine",
				description: "Bright",
				previewUrl: "https://files.cartesia.ai/sol.mp3",
			});
			expect(mockGet).toHaveBeenCalledWith("/voices/v-sol", {
				query: { expand: ["preview_file_url"] },
			});
		});

		it("finds no voice by an id the vendor has dropped", async () => {
			mockGet.mockRejectedValue(new MockNotFoundError("gone"));

			await expect(
				new CartesiaTTS("test-key").getVoice("v-gone"),
			).resolves.toBeNull();
		});

		it("surfaces any other failure of a lookup by id", async () => {
			mockGet.mockRejectedValue(new Error("down"));

			await expect(
				new CartesiaTTS("test-key").getVoice("v-down"),
			).rejects.toThrow("down");
		});
	});

	it("sends its key for a preview to Cartesia's file host alone", async () => {
		const fetchMock = vi.fn().mockResolvedValue(new Response("audio"));
		vi.stubGlobal("fetch", fetchMock);
		const provider = new CartesiaTTS("test-key");

		await provider.fetchVoicePreview("https://files.cartesia.ai/sol.mp3");
		await expect(
			provider.fetchVoicePreview("https://evil.example/sol.mp3"),
		).rejects.toThrow("Voice preview origin not allowed");

		expect(fetchMock).toHaveBeenCalledOnce();
		expect(
			new Headers(fetchMock.mock.calls[0][1].headers).get("authorization"),
		).toBe("Bearer test-key");
	});

	describe("search", () => {
		it("returns mapped voice info", async () => {
			mockGet.mockResolvedValue(
				makePage([
					{
						id: "v1",
						name: "English Voice",
						language: "en",
						gender: "feminine",
						description: "A warm voice",
						preview_file_url: "https://preview.mp3",
					},
					{
						id: "v2",
						name: "Neutral Voice",
						language: "en",
						gender: null,
						description: "Neutral",
						preview_file_url: null,
					},
				]),
			);

			const provider = new CartesiaTTS("test-key");
			const voices = await provider.search({ language: "en" });

			expect(voices).toEqual([
				{
					id: "v1",
					name: "English Voice",
					language: "en",
					gender: "feminine",
					description: "A warm voice",
					previewUrl: "https://preview.mp3",
				},
				{
					id: "v2",
					name: "Neutral Voice",
					language: "en",
					gender: undefined,
					description: "Neutral",
					previewUrl: undefined,
				},
			]);
			expect(mockGet).toHaveBeenCalledWith(
				"/voices",
				expect.objectContaining({
					query: expect.objectContaining({
						limit: 100,
						expand: ["preview_file_url"],
					}),
				}),
			);
		});

		it("passes gender filter and always fetches a full page from upstream", async () => {
			mockGet.mockResolvedValue(makePage([]));

			const provider = new CartesiaTTS("test-key");
			await provider.search({ gender: "masculine", limit: 5 });

			expect(mockGet).toHaveBeenCalledWith(
				"/voices",
				expect.objectContaining({
					query: expect.objectContaining({
						gender: "masculine",
						limit: 100,
						expand: ["preview_file_url"],
					}),
				}),
			);
		});

		it("applies limit after upstream + ranking", async () => {
			mockGet.mockResolvedValue(makePage(makeVoices(10)));

			const provider = new CartesiaTTS("test-key");
			const result = await provider.search({ limit: 3 });

			expect(result).toHaveLength(3);
		});

		it("leaves caching each page to Next's fetch, which hashes the API key", async () => {
			mockGet.mockResolvedValue(makePage(makeVoices(1)));

			await new CartesiaTTS("test-key").search({ language: "en" });

			expect(mockGet).toHaveBeenCalledWith(
				"/voices",
				expect.objectContaining({
					fetchOptions: { next: { revalidate: 3600 } },
				}),
			);
		});

		it("re-ranks voices by description similarity when semantic descriptors provided", async () => {
			mockGet.mockResolvedValue(
				makePage([
					{
						id: "v1",
						name: "Cold",
						language: "en",
						gender: "feminine",
						description: "cold robotic voice",
						preview_file_url: null,
					},
					{
						id: "v2",
						name: "Warm",
						language: "en",
						gender: "feminine",
						description: "warm british narrator",
						preview_file_url: null,
					},
				]),
			);
			mockEmbed.mockResolvedValue({ embedding: [1, 0] });
			mockEmbedMany.mockResolvedValue({
				embeddings: [
					[0, 1],
					[1, 0],
				],
			});

			const provider = new CartesiaTTS("test-key");
			const voices = await provider.search({ description: "warm british" });

			expect(voices.map((voice) => voice.id)).toEqual(["v2", "v1"]);
			expect(mockEmbed).toHaveBeenCalledWith(
				expect.objectContaining({ value: "warm british" }),
			);
			expect(mockEmbedMany).toHaveBeenCalledWith(
				expect.objectContaining({
					values: ["Cold cold robotic voice", "Warm warm british narrator"],
				}),
			);
		});

		it("ranks voices by the accent, pitch and age asked for", async () => {
			mockGet.mockResolvedValue(makePage(makeVoices(2)));
			mockEmbed.mockResolvedValue({ embedding: [0, 1] });
			mockEmbedMany.mockResolvedValue({
				embeddings: [
					[1, 0],
					[0, 1],
				],
			});

			const voices = await new CartesiaTTS("test-key").search({
				accent: "british",
				pitch: "low",
				age: "adult",
			});

			expect(voices.map((voice) => voice.id)).toEqual(["v1", "v0"]);
			expect(mockEmbed.mock.lastCall?.[0].value.split(" ").sort()).toEqual([
				"adult",
				"british",
				"low",
			]);
		});

		it("skips embedding when no semantic descriptors provided", async () => {
			mockGet.mockResolvedValue(
				makePage([
					{
						id: "v1",
						name: "A",
						language: "en",
						gender: "masculine",
						description: "first",
						preview_file_url: null,
					},
					{
						id: "v2",
						name: "B",
						language: "en",
						gender: "masculine",
						description: "second",
						preview_file_url: null,
					},
				]),
			);

			const provider = new CartesiaTTS("test-key");
			const voices = await provider.search({ gender: "masculine" });

			expect(voices.map((voice) => voice.id)).toEqual(["v1", "v2"]);
			expect(mockEmbed).not.toHaveBeenCalled();
			expect(mockEmbedMany).not.toHaveBeenCalled();
		});

		it("falls back to unranked results when embedding throws", async () => {
			mockGet.mockResolvedValue(
				makePage([
					{
						id: "v1",
						name: "A",
						language: "en",
						gender: "feminine",
						description: "first",
						preview_file_url: null,
					},
					{
						id: "v2",
						name: "B",
						language: "en",
						gender: "feminine",
						description: "second",
						preview_file_url: null,
					},
				]),
			);
			mockEmbed.mockRejectedValue(new Error("missing api key"));
			mockEmbedMany.mockResolvedValue({
				embeddings: [
					[1, 0],
					[0, 1],
				],
			});

			const provider = new CartesiaTTS("test-key");
			const voices = await provider.search({ description: "anything" });

			expect(voices.map((voice) => voice.id)).toEqual(["v1", "v2"]);
		});

		it("passes language filter to the API", async () => {
			mockGet.mockResolvedValue(makePage(makeVoices(5)));

			const provider = new CartesiaTTS("test-key");
			await provider.search({ language: "en" });

			expect(mockGet).toHaveBeenCalledWith(
				"/voices",
				expect.objectContaining({
					query: expect.objectContaining({ language: "en" }),
				}),
			);
		});
	});
});
