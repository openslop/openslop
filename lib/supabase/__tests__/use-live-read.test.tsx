// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLiveRead } from "../use-live-read";

type SubscribeCallback = (status: string) => void;
let onSubscribe: SubscribeCallback = () => {};

vi.mock("../client", () => {
	const channel = {
		on: () => channel,
		subscribe: (callback: SubscribeCallback) => {
			onSubscribe = callback;
			return channel;
		},
	};
	return {
		createClient: () => ({
			channel: () => channel,
			realtime: { setAuth: () => Promise.resolve() },
			removeChannel: () => Promise.resolve(),
		}),
	};
});

beforeEach(() => {
	vi.useFakeTimers();
});

describe("useLiveRead", () => {
	it("reads again once the channel joins, so a change made while joining is not missed", async () => {
		let balance = 5;
		const read = vi.fn(async () => balance);
		let value: number | undefined;
		function Probe() {
			value = useLiveRead(read, [{ table: "funds" }]);
			return null;
		}
		await act(async () => {
			createRoot(document.createElement("div")).render(<Probe />);
		});
		expect(value).toBe(5);

		balance = 25;
		await act(async () => {
			onSubscribe("SUBSCRIBED");
			await vi.advanceTimersByTimeAsync(1000);
		});

		expect(value).toBe(25);
	});
});
