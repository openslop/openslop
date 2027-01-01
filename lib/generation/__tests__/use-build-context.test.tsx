// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Descendant } from "slate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { EmptyProject } from "@/lib/project/__tests__/_empty-project";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { useBuildContext } from "../use-build-context";

const editor = { children: [] as Descendant[] };
vi.mock("slate-react", () => ({ useSlateStatic: () => editor }));

type ReadContext = ReturnType<typeof useBuildContext>;

function Reader({ onRead }: { onRead: (read: ReadContext) => void }) {
	onRead(useBuildContext());
	return null;
}

let root: Root;
let store: ProjectStore;
let context: ReadContext;
const render = () =>
	act(() =>
		root.render(
			<EmptyProject>
				<ProjectStoreProvider store={store}>
					<Reader onRead={(read) => (context = read)} />
				</ProjectStoreProvider>
			</EmptyProject>,
		),
	);

const script = (text: string) => scene([content("video", "vid-1", text)]);

beforeEach(() => {
	root = createRoot(document.createElement("div"));
	store = createProjectStore();
	editor.children = [script("shot one")];
	render();
});

afterEach(() => act(() => root.unmount()));

describe("useBuildContext", () => {
	it("keeps its identity while the document and the settings change", () => {
		const before = context;

		editor.children = [script("shot one, rewritten")];
		store.getState().updateVideoSettings({ aspectRatio: "9:16" });
		render();

		expect(context).toBe(before);
	});

	it("reads the canvas when called, not when rendered", () => {
		editor.children = [script("shot one, rewritten")];

		expect(context().canvas[0]?.children[0]).toMatchObject({
			text: "shot one, rewritten",
		});
	});

	it("reads the settings when called, not when rendered", () => {
		store.getState().updateVideoSettings({ aspectRatio: "9:16" });

		expect(context().settings.aspectRatio).toBe("9:16");
	});

	it("books what it builds to the open project", () => {
		expect(context().projectId).toBe("project-1");
	});

	it("reads every element of the document, assets first", () => {
		const style = asset("asset_style", { text: "noir" });
		editor.children = [style, script("shot one")];

		expect(context().canvas.map(({ id }) => id)).toEqual([style.id, "vid-1"]);
	});
});
