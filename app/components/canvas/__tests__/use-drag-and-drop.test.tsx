// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { DndContext } from "@dnd-kit/core";
import {
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { createEditor, type Editor } from "slate";
import { Slate, withReact, type RenderElementProps } from "slate-react";
import { afterEach, expect, it } from "vitest";
import { canvasCollisionDetection } from "../dnd/collision-detection";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DragHandle } from "../dnd/sortable-actions";
import { SortableItem } from "../dnd/sortable-item";
import { useDragAndDrop } from "../dnd/use-drag-and-drop";
import { content, scene } from "./_fixtures";

let root: Root;
let editor: Editor;
const container = document.body.appendChild(document.createElement("div"));

const CARDS = ["image-1", "image-2"];

function SortableCard({
	id,
	includeInsertMenu = false,
}: {
	id: string;
	includeInsertMenu?: boolean;
}) {
	return (
		<SortableItem
			sceneId="scene-1"
			attributes={{} as RenderElementProps["attributes"]}
			block={content("image", id)}
		>
			{includeInsertMenu && <button type="button">+</button>}
			<DragHandle />
			{id}
		</SortableItem>
	);
}

function KeyboardSortingProbe({
	includeInsertMenu = false,
}: {
	includeInsertMenu?: boolean;
}) {
	const {
		sensors,
		handleDragStart,
		handleDragOver,
		handleDragEnd,
		handleDragCancel,
	} = useDragAndDrop(editor);
	return (
		<DndContext
			sensors={sensors}
			collisionDetection={canvasCollisionDetection}
			onDragStart={handleDragStart}
			onDragOver={handleDragOver}
			onDragEnd={handleDragEnd}
			onDragCancel={handleDragCancel}
		>
			<SortableContext items={CARDS} strategy={verticalListSortingStrategy}>
				{CARDS.map((id) => (
					<SortableCard
						key={id}
						id={id}
						includeInsertMenu={includeInsertMenu}
					/>
				))}
			</SortableContext>
		</DndContext>
	);
}

async function mountCanvas(children: ReactNode) {
	editor = withReact(createEditor());
	root = createRoot(container);
	await act(async () =>
		root.render(
			<Slate
				editor={editor}
				initialValue={[
					scene(
						CARDS.map((id) => content("image", id)),
						"scene-1",
					),
				]}
			>
				<TooltipProvider>{children}</TooltipProvider>
			</Slate>,
		),
	);
}

function dragHandles() {
	return Array.from(
		container.querySelectorAll<HTMLButtonElement>(
			'button[aria-label="Drag to reorder"]',
		),
	);
}

function setSortableBounds(handles: HTMLButtonElement[]) {
	handles.forEach((handle, index) => {
		const sortable = handle.parentElement;
		if (!sortable) throw new Error("drag handle is missing its sortable item");
		const top = index * 100;
		Object.defineProperty(sortable, "getBoundingClientRect", {
			value: () => ({
				top,
				bottom: top + 100,
				left: 0,
				right: 300,
				width: 300,
				height: 100,
				x: 0,
				y: top,
				toJSON: () => ({}),
			}),
		});
	});
}

async function pressKey(target: EventTarget, code: string, key: string) {
	await act(async () => {
		target.dispatchEvent(
			new KeyboardEvent("keydown", {
				bubbles: true,
				cancelable: true,
				code,
				key,
			}),
		);
		await new Promise((resolve) => setTimeout(resolve, 0));
	});
}

afterEach(() => act(() => root.unmount()));

it("reorders cards with the keyboard", async () => {
	await mountCanvas(<KeyboardSortingProbe />);
	const handles = dragHandles();
	setSortableBounds(handles);

	const [firstHandle] = handles;
	const instructionId = firstHandle.getAttribute("aria-describedby");
	expect(instructionId).toBeTruthy();
	expect(document.getElementById(instructionId ?? "")?.textContent).toContain(
		"To pick up a draggable item",
	);
	firstHandle.focus();
	await pressKey(firstHandle, "Space", " ");
	expect(document.body.textContent).toContain(
		"Draggable item image-1 was moved over droppable area image-1.",
	);
	await pressKey(document, "ArrowDown", "ArrowDown");
	await pressKey(document, "Space", " ");

	const [onlyScene] = editor.children;
	expect(
		"children" in onlyScene && onlyScene.children.map((node) => node.id),
	).toEqual(["image-2", "image-1"]);
});

it("preserves drag-handle focus when another control precedes it", async () => {
	await mountCanvas(<KeyboardSortingProbe includeInsertMenu />);
	const handles = dragHandles();
	setSortableBounds(handles);

	const [firstHandle] = handles;
	firstHandle.focus();
	await pressKey(firstHandle, "Space", " ");
	await pressKey(document, "ArrowDown", "ArrowDown");
	await pressKey(document, "Space", " ");

	expect(document.activeElement).toBe(firstHandle);
});
