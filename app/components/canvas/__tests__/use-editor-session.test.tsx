// @vitest-environment happy-dom

import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Slate } from "slate-react";
import { Toaster } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import { insertElement } from "@/lib/canvas/insert-element";
import { removeBlock, updateElementText } from "@/lib/canvas/editor-ops";
import { getContentElements } from "@/lib/canvas/scenes";
import { DEFAULT_MODELS, listModels } from "@/lib/connectors/models";
import { leave } from "@/lib/components/__tests__/_leave";
import type { CanvasEditor } from "@/lib/canvas/types";
import { failedOutcome } from "@/lib/generation/element-generation";
import { buildNode } from "@/lib/generation/generation-graph";
import {
	GenerationQueueProvider,
	useGenerationQueue,
} from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import { storageOf } from "@/lib/generation/__tests__/_history";
import { content } from "@/lib/project/__tests__/_document";
import type { SaveProjectInput } from "@/lib/project/api";
import { AUTOSAVE_DEBOUNCE_MS } from "@/lib/project/autosave";
import type { CanvasHistory } from "@/lib/project/canvas-history";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import type { SavedProject } from "@/lib/project/saved-project";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { useEditorSession } from "../hooks/use-editor-session";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const saveProject = vi.hoisted(() =>
	vi.fn(async (_id: string, _input: SaveProjectInput) => {}),
);
vi.mock("@/lib/project/api", async (original) => ({
	...(await original<typeof import("@/lib/project/api")>()),
	saveProject,
}));
const createVersion = vi.hoisted(() =>
	vi.fn(async (_content: SavedProject) => ({
		id: "v1",
		updatedAt: "2026-12-01",
	})),
);
vi.mock("@/lib/project/canvas-version-storage", () => ({
	canvasVersionStorage: () => ({
		list: async () => [],
		read: async () => content("<image>an owl</image>"),
		create: createVersion,
		update: async (id: string) => ({ id, updatedAt: "2026-12-01" }),
	}),
}));

const FOX = "https://cdn.example/fox.png";

const pickedModel = (type: "image" | "music") => {
	const [{ provider, model }] = listModels(type).filter(
		(entry) => entry.provider !== DEFAULT_MODELS[type].provider,
	);
	return { provider, model };
};

let session:
	| { editor: CanvasEditor; queue: GenerationQueue; history: CanvasHistory }
	| undefined;
function Session() {
	const { editor, history, onDocumentChange } = useEditorSession();
	const queue = useGenerationQueue();
	useEffect(() => {
		session = { editor, queue, history };
	}, [editor, queue, history]);
	return (
		<Slate
			editor={editor}
			initialValue={editor.children}
			onValueChange={onDocumentChange}
		>
			{null}
		</Slate>
	);
}

const openedImage = () => {
	const [image] = getContentElements(session?.editor.children ?? []);
	if (!image) throw new Error("the script opened with no image");
	return image;
};

describe("useEditorSession", () => {
	it("on leaving, saves a result generated since the project opened, keeps it as a version and drops the cached page it opened from", async () => {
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
		const image = openedImage();

		act(() =>
			session?.queue.commitResult(buildNode(image, buildCtx([image])), {
				imageUrl: FOX,
				durationSec: 0,
			}),
		);
		expect(router.refresh).not.toHaveBeenCalled();
		await act(async () => root.unmount());

		const generation = {
			[image.id]: { state: "ready", result: { imageUrl: FOX } },
		};
		expect(saveProject.mock.lastCall?.[1]).toMatchObject({ generation });
		expect(createVersion.mock.lastCall?.[0]).toMatchObject({ generation });
		expect(router.refresh).toHaveBeenCalledOnce();
	});

	describe("while the project stays open", () => {
		const page = document.createElement("div");
		const root = createRoot(page);

		afterEach(() => {
			act(() => root.render(null));
		});

		const waitForAutosave = () =>
			act(() => vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS));

		/** Opens the project and lets the save that opening schedules pass, so only what a test does can save. */
		const open = async (store: ProjectStore, user = account) => {
			vi.useFakeTimers();
			act(() =>
				root.render(
					<ProjectProvider
						projectId="project-1"
						initialScript="<image>a fox</image>"
						initialTranscript={[]}
					>
						<ProjectStoreProvider store={store}>
							<AccountStoreProvider account={user}>
								<GenerationQueueProvider
									initialState={{}}
									storage={storageOf()}
								>
									<Session />
									<Toaster />
								</GenerationQueueProvider>
							</AccountStoreProvider>
						</ProjectStoreProvider>
					</ProjectProvider>,
				),
			);
			await waitForAutosave();
		};

		it("saves a result as it lands", async () => {
			await open(createProjectStore());
			const image = openedImage();

			act(() =>
				session?.queue.commitResult(buildNode(image, buildCtx([image])), {
					imageUrl: FOX,
					durationSec: 0,
				}),
			);
			await waitForAutosave();

			expect(saveProject.mock.lastCall?.[1].generation).toMatchObject({
				[image.id]: { state: "ready", result: { imageUrl: FOX } },
			});
		});

		it("saves a first generation that failed, so leaving does not ask", async () => {
			await open(createProjectStore());
			const { id } = openedImage();

			act(() => session?.queue.setError(id, "No credits left"));
			await waitForAutosave();

			expect(saveProject.mock.lastCall?.[1].generation).toEqual({
				[id]: failedOutcome("No credits left"),
			});
			expect(leave()).toBe(false);
		});

		const rewriteImage = (text: string) =>
			act(async () => {
				if (!session) throw new Error("no project is open");
				updateElementText(session.editor, openedImage().id, text);
			});

		it("saves an edit to the script", async () => {
			await open(createProjectStore());

			await rewriteImage("an owl");
			await waitForAutosave();

			expect(saveProject.mock.lastCall?.[1].script).toContain("an owl");
		});

		it("saves an edit at once when the page is hidden", async () => {
			await open(createProjectStore());

			await rewriteImage("a heron");
			await act(async () => window.dispatchEvent(new Event("pagehide")));

			expect(saveProject.mock.lastCall?.[1].script).toContain("a heron");
		});

		it("asks before leaving until an edit is saved", async () => {
			await open(createProjectStore());

			await rewriteImage("a badger");
			expect(leave()).toBe(true);

			await waitForAutosave();
			expect(leave()).toBe(false);
		});

		it("does not ask before leaving once a first generation is cancelled", async () => {
			await open(createProjectStore());
			vi.stubGlobal("fetch", () => new Promise(() => {}));
			const { id } = openedImage();
			act(() => session?.queue.enqueueGraph([imageNode(id)]));
			await rewriteImage("a mole");
			await waitForAutosave();

			act(() => session?.queue.cancel(id));

			expect(leave()).toBe(false);
		});

		it("never generates an element deleted while it was queued", async () => {
			await open(createProjectStore());
			vi.stubGlobal("fetch", () => new Promise(() => {}));
			const { id } = openedImage();
			const ahead = ["a", "b", "c"].map((name) => imageNode(name));
			act(() => session?.queue.enqueueGraph([...ahead, imageNode(id)]));
			expect(session?.queue.getJob(id)?.state).toBe("queued");

			await act(async () => {
				if (session) removeBlock(session.editor, id);
			});

			expect(session?.queue.getJob(id)).toBeNull();
		});

		const letToastsSettle = async () => {
			await act(() => vi.advanceTimersByTimeAsync(100));
			await act(() => vi.advanceTimersByTimeAsync(400));
		};
		const save = async (text: string) => {
			await rewriteImage(text);
			await waitForAutosave();
			await letToastsSettle();
		};

		it("says a save failed after an earlier one landed, until the next one lands", async () => {
			await open(createProjectStore());

			await save("a lynx");
			expect(page.textContent).toBe("Saved");

			vi.spyOn(console, "error").mockImplementation(() => {});
			saveProject.mockRejectedValueOnce(new Error("offline"));
			await save("a stoat");
			expect(page.textContent).toBe("Save failed: offline");

			await save("a marten");
			expect(page.textContent).toBe("Saved");
		});

		it("still says a save failed on coming back to a tab where an earlier one landed", async () => {
			await open(createProjectStore());
			const heldFrames: FrameRequestCallback[] = [];
			const frames = vi
				.spyOn(globalThis, "requestAnimationFrame")
				.mockImplementation((frame) => heldFrames.push(frame));
			await save("a lynx");
			vi.spyOn(console, "error").mockImplementation(() => {});
			saveProject.mockRejectedValueOnce(new Error("offline"));
			await save("a stoat");

			frames.mockRestore();
			act(() => heldFrames.forEach((frame) => frame(0)));
			await letToastsSettle();

			expect(page.textContent).toBe("Save failed: offline");
		});

		it("saves a changed project setting", async () => {
			const store = createProjectStore();
			await open(store);

			act(() => store.getState().updateVideoSettings({ filmGrain: true }));
			await waitForAutosave();

			expect(saveProject.mock.lastCall?.[1].store.videoSettings).toMatchObject({
				filmGrain: true,
			});
		});

		it("keeps what it saves as a version to go back to", async () => {
			const store = createProjectStore();
			await open(store);

			act(() => store.getState().updateVideoSettings({ filmGrain: true }));
			await waitForAutosave();

			expect(session?.history.getState().versions).toHaveLength(1);
		});

		it("saves an old version once it is restored", async () => {
			await open(createProjectStore());
			await act(async () => session?.history.preview("v1"));
			await waitForAutosave();
			expect(saveProject).not.toHaveBeenCalled();

			act(() => session?.history.restore());
			await waitForAutosave();

			expect(saveProject.mock.lastCall?.[1].script).toContain("an owl");
		});

		it("puts new elements on the project's model, or the account's where it sets none", async () => {
			const projectImage = pickedModel("image");
			const accountMusic = pickedModel("music");
			const store = createProjectStore();
			await open(store, {
				...account,
				models: { image: DEFAULT_MODELS.image, music: accountMusic },
			});
			act(() => store.getState().updateModels({ image: projectImage }));

			await act(async () => {
				if (!session) throw new Error("no project is open");
				insertElement(session.editor, "music", [0]);
				insertElement(session.editor, "image", [0]);
			});

			const [image, music] = getContentElements(session?.editor.children ?? []);
			expect(image?.generationAttributes).toMatchObject(projectImage);
			expect(music?.generationAttributes).toMatchObject(accountMusic);
		});

		it("asks before leaving while an old version is on screen", async () => {
			await open(createProjectStore());
			expect(leave()).toBe(false);

			await act(async () => session?.history.preview("v1"));
			expect(leave()).toBe(true);

			act(() => session?.history.backToLatest());
			expect(leave()).toBe(false);
		});
	});
});
