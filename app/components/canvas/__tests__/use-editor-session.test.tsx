// @vitest-environment happy-dom

import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { getContentElements } from "@/lib/canvas/scenes";
import type { CanvasEditor } from "@/lib/canvas/types";
import { buildNode } from "@/lib/generation/generation-graph";
import {
	GenerationQueueProvider,
	useGenerationQueue,
} from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { storageOf } from "@/lib/generation/__tests__/_history";
import type { SaveProjectInput } from "@/lib/project/api";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { AccountSchema } from "@/lib/user/account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { useEditorSession } from "../hooks/use-editor-session";

const account = {
	...AccountSchema.parse({
		id: "ada",
		email: "ada@example.com",
		user_metadata: {},
	}),
	providerKeys: [],
};

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => {
	const router = { refresh };
	return { useRouter: () => router };
});

const saveProject = vi.hoisted(() =>
	vi.fn(async (_id: string, _input: SaveProjectInput) => {}),
);
vi.mock("@/lib/project/api", async (original) => ({
	...(await original<typeof import("@/lib/project/api")>()),
	saveProject,
}));
vi.mock("@/lib/project/canvas-version-storage", () => ({
	canvasVersionStorage: () => ({
		list: async () => [],
		read: () => Promise.reject(new Error("no versions here")),
		create: async () => "v1",
		update: async () => {},
	}),
}));

const FOX = "https://cdn.example/fox.png";

let session: { editor: CanvasEditor; queue: GenerationQueue } | undefined;
function Session() {
	const { editor } = useEditorSession();
	const queue = useGenerationQueue();
	useEffect(() => {
		session = { editor, queue };
	}, [editor, queue]);
	return null;
}

describe("useEditorSession", () => {
	it("on leaving, saves a result generated since the project opened and drops the cached page it opened from", async () => {
		const root = createRoot(document.createElement("div"));
		act(() =>
			root.render(
				<ProjectProvider
					projectId="project-1"
					initialScript="<image>a fox</image>"
					initialTranscript={[]}
				>
					<ProjectStoreProvider store={createProjectStore()}>
						<AccountStoreProvider account={account}>
							<GenerationQueueProvider initialState={{}} storage={storageOf()}>
								<Session />
							</GenerationQueueProvider>
						</AccountStoreProvider>
					</ProjectStoreProvider>
				</ProjectProvider>,
			),
		);
		const [image] = getContentElements(session?.editor.children ?? []);
		if (!image) throw new Error("the script opened with no image");

		act(() =>
			session?.queue.commitResult(buildNode(image, buildCtx([image])), {
				imageUrl: FOX,
				durationSec: 0,
			}),
		);
		expect(refresh).not.toHaveBeenCalled();
		await act(async () => root.unmount());

		expect(saveProject.mock.lastCall?.[1].generation).toMatchObject({
			[image.id]: { state: "ready", result: { imageUrl: FOX } },
		});
		expect(refresh).toHaveBeenCalledOnce();
	});
});
