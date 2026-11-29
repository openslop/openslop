// @vitest-environment happy-dom

import { act } from "react";
import { useSlateStatic } from "slate-react";
import { afterEach, describe, expect, it } from "vitest";
import {
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import type { RenderLayout } from "@/lib/render/types";
import { useRenderLayout } from "../use-render-layout";

let canvas: ReturnType<typeof mountOnCanvas> | undefined;
afterEach(() => canvas?.unmount());

function Reader({ onRead }: { onRead: (layout: RenderLayout) => void }) {
	onRead(useRenderLayout(useSlateStatic()).layout);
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
});
