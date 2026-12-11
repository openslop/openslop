import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchVoices, voicePreview } from "../voices";

/** Routes are app-relative, so they parse against any origin. */
const parseUrl = (url: string) => new URL(url, "http://localhost");

const HOSTED_TTS = { provider: "openslop", model: "Sonic 3.6" } as const;
const BYOK_TTS = { provider: "cartesia", model: "Sonic 3.6" } as const;

describe("voices", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
	});

	it("searches voices with the query it was given", async () => {
		const voices = [
			{ id: "v1", name: "Alice", gender: "feminine", description: "Warm" },
		];
		fetchMock.mockResolvedValue(Response.json({ voices }));

		expect(
			await searchVoices(HOSTED_TTS, { gender: "feminine", limit: 5 }),
		).toEqual(voices);
		const url = parseUrl(fetchMock.mock.calls[0][0] as string);
		expect(url.pathname).toBe("/api/v1/tts/voices");
		expect(url.searchParams.get("gender")).toBe("feminine");
		expect(url.searchParams.get("limit")).toBe("5");
		expect(url.searchParams.get("provider")).toBe("openslop");
		expect(url.searchParams.get("model")).toBe("Sonic 3.6");
	});

	it("hands previews back as the vendor names them", async () => {
		const voices = [
			{
				id: "v1",
				name: "Alice",
				description: "Warm",
				previewUrl: "https://vendor/a.mp3",
			},
		];
		fetchMock.mockResolvedValue(Response.json({ voices }));

		await expect(searchVoices(BYOK_TTS, {})).resolves.toEqual(voices);
	});

	it("asks its own family for a voice's preview, naming the model", async () => {
		const preview = { url: "https://assets/preview.mp3", durationSec: 6 };
		fetchMock.mockResolvedValue(Response.json({ preview }));

		await expect(voicePreview(BYOK_TTS, "v-sol")).resolves.toEqual(preview);

		const url = parseUrl(fetchMock.mock.calls[0][0] as string);
		expect(url.pathname).toBe("/api/third-party/tts/voices/preview");
		expect(url.searchParams.get("voiceId")).toBe("v-sol");
		expect(url.searchParams.get("provider")).toBe("cartesia");
		expect(url.searchParams.get("model")).toBe("Sonic 3.6");
	});

	it("names its model when the key is the user's own", async () => {
		fetchMock.mockResolvedValue(Response.json({ voices: [] }));

		await searchVoices(BYOK_TTS, { query: undefined });

		const url = parseUrl(fetchMock.mock.calls[0][0] as string);
		expect(url.pathname).toBe("/api/third-party/tts/voices");
		expect(url.searchParams.get("provider")).toBe("cartesia");
		expect(url.searchParams.get("model")).toBe("Sonic 3.6");
		expect(url.searchParams.has("query")).toBe(false);
	});
});
