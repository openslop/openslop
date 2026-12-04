// @vitest-environment happy-dom

import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import {
	GenerationQueueProvider,
	useElementHistoryStore,
	useGenerationQueue,
} from "../generation-queue-provider";
import type { ElementHistory, ElementVersionStorage } from "../history";
import type { GenerationQueue } from "../queue";
import { imageNode } from "./_graph";

const storage: ElementVersionStorage = {
	read: async () => [],
	write: async (version) => ({
		...version,
		createdAt: "2026-01-01T00:00:00.000Z",
	}),
};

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

describe("GenerationQueueProvider", () => {
	it("files every result the queue commits in the element's history", async () => {
		const root = createRoot(document.createElement("div"));
		await act(async () =>
			root.render(
				<GenerationQueueProvider initialState={{}} storage={storage}>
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
});
