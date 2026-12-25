import { inspect } from "node:util";
import { expect, it, vi } from "vitest";

/** Refuses as `ws` does, with an event that holds the socket and so its auth header. */
class RefusingSocket {
	constructor(
		_url: URL,
		readonly options: object,
	) {}

	addEventListener(type: string, listener: (event: object) => void) {
		if (type !== "error") return;
		queueMicrotask(() =>
			listener({ message: "Unexpected server response: 429", target: this }),
		);
	}

	removeEventListener() {}
}

it("says why Cartesia refused to connect, without the API key", async () => {
	// The SDK loads `ws` through `require`, which the production bundle has and Node's ESM lacks
	vi.stubGlobal("require", () => ({ WebSocket: RefusingSocket }));
	const { CartesiaTTS } = await import("../tts/cartesia");

	const error: unknown = await new CartesiaTTS("sk_car_secret")
		.generate({ prompt: "hello", voiceId: "voice-1", model: "sonic-3.6" })
		.catch((reason: unknown) => reason);

	expect(inspect(error, { depth: null })).not.toContain("sk_car_secret");
	expect(error).toEqual(new Error("Cartesia: Unexpected server response: 429"));
});
