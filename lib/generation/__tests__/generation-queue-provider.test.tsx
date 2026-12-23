// @vitest-environment happy-dom

import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import {
	GenerationQueueProvider,
	useElementHistoryStore,
	useGenerationQueue,
} from "../generation-queue-provider";
import type { ElementHistory } from "../history";
import type { GenerationQueue } from "../queue";
import { imageNode } from "./_graph";
import { storageOf } from "./_history";

vi.mock("@/lib/connectors/factory", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/connectors/factory")>()),
	createConnector: () => ({ generate: () => new Promise(() => {}) }),
}));

let queue: GenerationQueue | undefined;
let history: ElementHistory | undefined;
function Probe() {
	const probedQueue = useGenerationQueue();
	const probedHistory = useElementHistoryStore();
	useEffect(() => {
		queue = probedQueue;
		history = probedHistory;
	}, [probedQueue, probedHistory]);
	return null;
}

const leave = () => {
	const event = new Event("beforeunload", { cancelable: true });
	window.dispatchEvent(event);
	return event.defaultPrevented;
};

describe("GenerationQueueProvider", () => {
	it("files every result the queue commits in the element's history", async () => {
		const root = createRoot(document.createElement("div"));
		await act(async () =>
			root.render(
				<GenerationQueueProvider initialState={{}} storage={storageOf()}>
					<Probe />
				</GenerationQueueProvider>,
			),
		);

		await act(async () =>
			queue?.commitResult(imageNode("img"), {
				imageUrl: "img.png",
				durationSec: 0,
			}),
		);

		expect(history?.get("img")).toMatchObject([
			{ result: { imageUrl: "img.png" } },
		]);
		act(() => root.unmount());
	});

	it("asks before the tab closes while a generation is still running", async () => {
		const root = createRoot(document.createElement("div"));
		await act(async () =>
			root.render(
				<GenerationQueueProvider initialState={{}} storage={storageOf()}>
					<Probe />
				</GenerationQueueProvider>,
			),
		);
		expect(leave()).toBe(false);

		await act(async () => queue?.enqueueGraph([imageNode("img")]));

		expect(leave()).toBe(true);
		act(() => root.unmount());
	});

	it("drops its jobs when the project closes", async () => {
		const root = createRoot(document.createElement("div"));
		await act(async () =>
			root.render(
				<GenerationQueueProvider initialState={{}} storage={storageOf()}>
					<Probe />
				</GenerationQueueProvider>,
			),
		);
		queue?.enqueueGraph([imageNode("img")]);
		expect(queue?.getJobCount()).toBe(1);

		act(() => root.unmount());

		expect(queue?.getJobCount()).toBe(0);
	});
});
