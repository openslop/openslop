import { Transforms } from "slate";
import { withHistory } from "slate-history";
import { describe, expect, it } from "vitest";
import {
	asset,
	labels,
	makeEditor,
	references,
	stored,
} from "@/lib/canvas/__tests__/_assets";
import { hasResettableAssets, resetProject } from "../reset-project";
import { createProjectStore, extractStoreSnapshot } from "../store";

function filledProject() {
	const editor = makeEditor([
		asset("asset_media_image"),
		asset("asset_style", { text: "noir" }),
		asset("asset_avatar", { name: "Mia", text: "a girl" }),
		references("https://img/a.png"),
	]);
	const store = createProjectStore();
	store.getState().updateScriptSettings({ template: "true-crime" });
	store.getState().updateVideoSettings({ aspectRatio: "9:16" });
	return { editor, store };
}

describe("resetProject", () => {
	it("leaves a fresh project with only the Media panel's drafts", () => {
		const { editor, store } = filledProject();

		resetProject(editor, store);

		expect(extractStoreSnapshot(store)).toEqual(
			extractStoreSnapshot(createProjectStore()),
		);
		expect(labels(editor.children)).toEqual(["asset_media_image"]);
		expect(hasResettableAssets(editor.children)).toBe(false);
	});

	it("puts every asset and setting back, in order, on restore", () => {
		const { editor, store } = filledProject();
		const before = {
			project: extractStoreSnapshot(store),
			assets: labels(editor.children),
		};

		resetProject(editor, store)();

		expect(extractStoreSnapshot(store)).toEqual(before.project);
		expect(labels(editor.children)).toEqual(before.assets);
	});

	it("leaves nothing for the editor's undo to bring back by halves", () => {
		const { store } = filledProject();
		const editor = withHistory(filledProject().editor);
		Transforms.insertText(editor, "dark ", { at: { path: [1, 0], offset: 0 } });

		const restore = resetProject(editor, store);
		expect(editor.history.undos).toEqual([]);
		restore();
		expect(editor.history.undos).toEqual([]);
	});
});

describe("hasResettableAssets", () => {
	it("ignores the media drafts and a references asset with none left", () => {
		expect(
			hasResettableAssets([asset("asset_media_image"), references()]),
		).toBe(false);
		expect(hasResettableAssets([references(stored("a.png"))])).toBe(true);
		expect(hasResettableAssets([asset("asset_style")])).toBe(true);
	});
});
