// @vitest-environment happy-dom

import { act } from "react";
import { useSlateStatic } from "slate-react";
import { afterEach, describe, expect, it } from "vitest";
import {
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { content, scene } from "@/app/components/canvas/__tests__/fixtures";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import {
	GenerationQueueProvider,
	useGenerationQueue,
} from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import type { RenderLayout } from "@/lib/render/types";
import { useRenderLayout } from "../use-render-layout";

let canvas: ReturnType<typeof mountOnCanvas> | undefined;
afterEach(() => canvas?.unmount());

function Reader({
	onRead,
}: {
	onRead: (layout: RenderLayout, queue: GenerationQueue) => void;
}) {
	onRead(useRenderLayout(useSlateStatic()).layout, useGenerationQueue());
	return null;
}

describe("useRenderLayout", () => {
	it("lays the video out again with whatever video setting changes", async () => {
		const store = createProjectStore();
		let layout: RenderLayout | undefined;
		canvas = mountOnCanvas();
		await canvas.render(
			<ProjectStoreProvider store={store}>
				<GenerationQueueProvider initialState={{}} storage={noHistory}>
					<Reader onRead={(read) => (layout = read)} />
				</GenerationQueueProvider>
			</ProjectStoreProvider>,
		);

		act(() => store.getState().updateVideoSettings({ filmGrain: true }));

		expect(layout?.filmGrain).toBe(true);
	});

	it("lays out a narration once its result lands", async () => {
		let layout: RenderLayout | undefined;
		let queue: GenerationQueue | undefined;
		canvas = mountOnCanvas([
			scene([content("speech", "speech-1", "hello")], "scene-1"),
		]);
		await canvas.render(
			<ProjectStoreProvider store={createProjectStore()}>
				<GenerationQueueProvider initialState={{}} storage={noHistory}>
					<Reader
						onRead={(read, readQueue) => {
							layout = read;
							queue = readQueue;
						}}
					/>
				</GenerationQueueProvider>
			</ProjectStoreProvider>,
		);
		expect(layout?.sequences.speech).toBeUndefined();

		act(() =>
			queue?.restoreResult({
				elementId: "speech-1",
				inputs: inputsFor("hello"),
				result: { durationSec: 2, audioUrl: "https://x.test/hello.mp3" },
				connectorType: "tts",
				elementType: "speech",
				pinned: false,
			}),
		);

		expect(layout?.sequences.speech?.map(({ element }) => element.id)).toEqual([
			"speech-1",
		]);
	});
});
