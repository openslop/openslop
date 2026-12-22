// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLiveRead } from "../use-live-read";

type SubscribeCallback = (status: string) => void;
let onSubscribe: SubscribeCallback = () => {};
let onTableChange = () => {};

vi.mock("../client", () => {
	const channel = {
		on: (_event: string, _filter: object, callback: () => void) => {
			onTableChange = callback;
			return channel;
		},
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

	it("reads again when a watched table changes, so a billed job shows in the balance", async () => {
		let balance = 5;
		let value: number | undefined;
		function Probe() {
			value = useLiveRead(async () => balance, [{ table: "jobs" }]);
			return null;
		}
		await act(async () => {
			createRoot(document.createElement("div")).render(<Probe />);
		});

		balance = 4.2;
		await act(async () => {
			onTableChange();
			await vi.advanceTimersByTimeAsync(1000);
		});

		expect(value).toBe(4.2);
	});
});
