// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { createEditor, Transforms } from "slate";
import { Editable, Slate, withReact } from "slate-react";
import { expect, it, vi } from "vitest";
import { content, scene } from "@/app/components/canvas/__tests__/_fixtures";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setAsset } from "@/lib/canvas/asset-ops";
import { isScene } from "@/lib/canvas/scenes";
import type { Scene } from "@/lib/canvas/types";
import { Storyboard } from "../storyboard";

let scenes: Scene[] = [];
vi.mock("../../render-layout-context", () => ({
	useLayout: () => ({ layout: { width: 9, height: 16 }, segments: [], scenes }),
}));
vi.mock("../../use-select-scene", () => ({ useSelectScene: () => () => {} }));
vi.mock("../storyboard-scene", () => ({ StoryboardScene: () => null }));

it("adds the scene before the one clicked after an edit and a new asset", () => {
	const editor = withReact(createEditor());
	editor.defaultModels = () => ({});
	editor.children = [
		scene([content("speech", "a")], "first"),
		scene([content("speech", "b")], "second"),
	];
	scenes = editor.children.filter(isScene);
	const root = createRoot(
		document.body.appendChild(document.createElement("div")),
	);
	act(() =>
		root.render(
			<TooltipProvider>
				<Slate editor={editor} initialValue={editor.children}>
					<Editable />
					<Storyboard />
				</Slate>
			</TooltipProvider>,
		),
	);

	act(() => {
		Transforms.insertText(editor, "typed", { at: [1, 0, 0] });
		setAsset(editor, "asset_style", undefined, { text: "noir" });
	});
	const [, beforeSecond] = document.querySelectorAll<HTMLElement>(
		'button[aria-label="Add scene"]',
	);
	act(() => beforeSecond.click());

	expect(editor.children.map((node) => node.id)).toEqual([
		expect.any(String),
		"first",
		expect.any(String),
		"second",
	]);
	act(() => root.unmount());
});
