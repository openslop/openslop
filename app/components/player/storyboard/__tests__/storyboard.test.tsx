// @vitest-environment happy-dom

import { act } from "react";
import { Transforms } from "slate";
import { Editable } from "slate-react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import {
	click,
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
	useLayout: () => ({ layout: { width: 9, height: 16, fps: 30 }, scenes }),
	useSceneSegment: ({ id }: Scene) =>
		id === "second" ? { start: 4 } : undefined,
}));
const { jumpTo } = vi.hoisted(() => ({ jumpTo: vi.fn() }));
vi.mock("@/app/components/player/player-control-context", () => ({
	usePlayerControl: () => ({ jumpTo }),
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

const selectedScene = () =>
	document.querySelector('[aria-current="true"]')?.getAttribute("aria-label");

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

it("selects the clicked scene and jumps to its start", async () => {
	await click('button[aria-label="Scene 2"]');

	expect(selectedScene()).toBe("Scene 2");
	expect(jumpTo).toHaveBeenCalledExactlyOnceWith(120);
});

it("selects a scene with nothing on the timeline without seeking", async () => {
	await click('button[aria-label="Scene 1"]');

	expect(selectedScene()).toBe("Scene 1");
	expect(jumpTo).not.toHaveBeenCalled();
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
