import { beforeEach, describe, expect, it, vi } from "vitest";
import { validateCartesiaKey } from "../cartesia";
import { validateElevenLabsKey } from "../elevenlabs";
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
