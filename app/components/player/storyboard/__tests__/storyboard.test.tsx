// @vitest-environment happy-dom

import { act } from "react";
import { Transforms } from "slate";
import { Editable } from "slate-react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import {
	clickButton,
	mountOnCanvas,
} from "@/app/components/canvas/__tests__/_mount";
import { ActiveSceneProvider } from "@/app/components/scene-selection/active-scene-context";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setAsset } from "@/lib/canvas/asset-ops";
import { isScene } from "@/lib/canvas/scenes";
import type { Scene } from "@/lib/canvas/types";
import { Storyboard } from "../storyboard";

let scenes: Scene[] = [];
vi.mock("@/app/components/player/render-layout-context", () => ({
	useLayout: () => ({ layout: { width: 9, height: 16 }, segments: [], scenes }),
}));
vi.mock("@/app/components/player/use-select-scene", () => ({
	useSelectScene: () => () => {},
}));

let canvas: ReturnType<typeof mountOnCanvas>;
beforeEach(() => {
	canvas = mountOnCanvas([
		scene([content("speech", "a")], "first"),
		scene([content("speech", "b")], "second"),
	]);
	scenes = canvas.editor.children.filter(isScene);
	canvas.render(
		<TooltipProvider>
			<ActiveSceneProvider>
				<Editable />
				<Storyboard />
			</ActiveSceneProvider>
		</TooltipProvider>,
	);
});
afterEach(() => canvas.unmount());

it("adds the scene before the one clicked after an edit and a new asset", () => {
	const { editor } = canvas;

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
});

it("deletes the scene the user picked once they confirm, and no other", async () => {
	const { editor } = canvas;

	act(() => {
		document
			.querySelector('button[aria-label="Scene 2"]')
			?.dispatchEvent(
				new KeyboardEvent("keydown", { key: "Delete", bubbles: true }),
			);
	});
	expect(editor.children.map((node) => node.id)).toEqual(["first", "second"]);

	await clickButton("Delete scene");
	expect(editor.children.map((node) => node.id)).toEqual(["first"]);
});
