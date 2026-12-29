// @vitest-environment happy-dom

import { act } from "react";
import type { Descendant } from "slate";
import { useSlateStatic } from "slate-react";
import { afterEach, describe, expect, it } from "vitest";
import {
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { setTrimPoint } from "@/lib/canvas/editor-ops";
import type { SavedOutcomes } from "@/lib/generation/element-generation";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { readyOutcome } from "@/lib/generation/__tests__/_generations";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import type { RenderLayout } from "@/lib/render/types";
import { useRenderLayout } from "../use-render-layout";

let canvas: ReturnType<typeof mountOnCanvas>;
let store: ProjectStore;
let queue: GenerationQueue;
let layout: RenderLayout;
afterEach(() => canvas.unmount());

function Reader({ onRead }: { onRead: (layout: RenderLayout) => void }) {
	onRead(useRenderLayout(useSlateStatic()).layout);
	return null;
}

function open(children: Descendant[] = [], outcomes: SavedOutcomes = {}) {
	store = createProjectStore();
	canvas = mountOnCanvas(children);
	canvas.render(
		<ProjectStoreProvider store={store}>
			<GenerationQueueProvider initialState={outcomes} storage={noHistory}>
				<QueueReader onRead={(read) => (queue = read)} />
				<Reader onRead={(read) => (layout = read)} />
			</GenerationQueueProvider>
		</ProjectStoreProvider>,
	);
}

describe("useRenderLayout", () => {
	it("lays the video out again with whatever video setting changes", () => {
		open();

		act(() => store.getState().updateVideoSettings({ filmGrain: true }));

		expect(layout.filmGrain).toBe(true);
	});

	it("puts an element in the video once it finishes generating", async () => {
		open([scene([content("image", "fox")])]);
		expect(layout.series).toEqual([]);

		await act(async () =>
			queue.commitResult(imageNode("fox"), {
				imageUrl: "https://cdn/fox.png",
				durationSec: 0,
			}),
		);

		expect(layout.series).toMatchObject([
			{ element: { id: "fox", url: "https://cdn/fox.png" } },
		]);
	});

	it("shortens the video when a clip in it is trimmed", async () => {
		open([scene([content("video", "run")])], {
			run: readyOutcome({ videoUrl: "https://cdn/run.mp4", durationSec: 10 }),
		});
		expect(layout.totalDurationSec).toBe(10);

		await act(async () => setTrimPoint(canvas.editor, "run", "end", 4));

		expect(layout.totalDurationSec).toBe(4);
	});
});
