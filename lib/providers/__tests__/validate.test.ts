import { beforeEach, describe, expect, it, vi } from "vitest";
import { validateCartesiaKey } from "../cartesia";
import { validateElevenLabsKey } from "../elevenlabs";
import { ElevenLabsSFX } from "../sfx/elevenlabs";
import { ElevenLabsSTT } from "../stt/elevenlabs";
import { CartesiaTTS } from "../tts/cartesia";
import { rejected, validateByProbe } from "../validate";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
	vi.stubGlobal("fetch", fetchMock);
});

describe("checking a provider key", () => {
	it.each([
		["ElevenLabs", validateElevenLabsKey, "xi-api-key"],
		["Cartesia", validateCartesiaKey, "x-api-key"],
	])("shows %s the key where it looks for it", async (_, validate, header) => {
		fetchMock.mockResolvedValue(new Response("{}"));

		await expect(validate("the-key")).resolves.toEqual({ ok: true });

		const init = fetchMock.mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get(header)).toBe("the-key");
	});

	it("reads a forbidden key as rejected, not as an outage", async () => {
		fetchMock.mockResolvedValue(new Response("{}", { status: 403 }));

		await expect(validateByProbe("https://vendor.test")).resolves.toEqual(
			rejected,
		);
	});
});

describe("calling a vendor through its SDK", () => {
	it.each([
		[
			"ElevenLabs for a sound",
			() =>
				new ElevenLabsSFX("user-key").generate({
					prompt: "boom",
					model: "eleven_text_to_sound_v3",
				}),
			"xi-api-key",
		],
		[
			"ElevenLabs for captions",
			() =>
				new ElevenLabsSTT("user-key").generate({
					prompt: "",
					mediaUrl: "https://assets.test/clip.mp4",
					model: "scribe_v3",
				}),
			"xi-api-key",
		],
		[
			"Cartesia for a voice",
			() => new CartesiaTTS("user-key").getVoice("v-sol"),
			"authorization",
		],
	])(
		"asks %s with the user's own key, never the hosted one",
		async (_, call, header) => {
			vi.stubEnv("ELEVENLABS_API_KEY", "hosted-key");
			vi.stubEnv("CARTESIA_API_KEY", "hosted-key");
			fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));

			await expect(call()).rejects.toThrow();

			const init = fetchMock.mock.calls[0]?.[1];
			expect(new Headers(init?.headers).get(header)).toContain("user-key");
		},
	);
});
