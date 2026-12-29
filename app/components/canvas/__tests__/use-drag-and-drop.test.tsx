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
import { TooltipProvider } from "@/components/ui/tooltip";
import { DragHandle } from "../dnd/sortable-actions";
import { SortableItem } from "../dnd/sortable-content";
import { useDragAndDrop } from "../dnd/use-drag-and-drop";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";

let root: Root;
let editor: Editor;
const container = document.body.appendChild(document.createElement("div"));

const CARDS = ["image-1", "image-2", "image-3"];

function KeyboardSortingProbe({
	leadingControl = false,
}: {
	leadingControl?: boolean;
}) {
	const { dndContextProps } = useDragAndDrop(editor);
	return (
		<DndContext {...dndContextProps}>
			<SortableContext items={CARDS} strategy={verticalListSortingStrategy}>
				{CARDS.map((id) => (
					<SortableItem
						key={id}
						id={id}
						attributes={{} as RenderElementProps["attributes"]}
					>
						{leadingControl && <button type="button">+</button>}
						<DragHandle />
						{id}
					</SortableItem>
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

async function mouse(
	target: EventTarget,
	type: "pointerdown" | "pointermove" | "pointerup",
	clientY: number,
) {
	await act(async () => {
		target.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				isPrimary: true,
				button: 0,
				clientX: 10,
				clientY,
			}),
		);
		await new Promise((resolve) => setTimeout(resolve, 0));
	});
}

function cardOrder() {
	const [onlyScene] = editor.children;
	return "children" in onlyScene && onlyScene.children.map((node) => node.id);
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

	expect(cardOrder()).toEqual(["image-2", "image-1", "image-3"]);
});

it("moves a card to where the mouse drops it", async () => {
	await mountCanvas(<KeyboardSortingProbe />);
	const handles = dragHandles();
	setSortableBounds(handles);

	await mouse(handles[0], "pointerdown", 50);
	await mouse(document, "pointermove", 250);
	await mouse(document, "pointerup", 250);

	expect(cardOrder()).toEqual(["image-2", "image-3", "image-1"]);
});

it("preserves drag-handle focus when another control precedes it", async () => {
	await mountCanvas(<KeyboardSortingProbe leadingControl />);
	const handles = dragHandles();
	setSortableBounds(handles);

	const [firstHandle] = handles;
	firstHandle.focus();
	await pressKey(firstHandle, "Space", " ");
	await pressKey(document, "ArrowDown", "ArrowDown");
	firstHandle.blur();
	await pressKey(document, "Space", " ");
	await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

	expect(document.activeElement).toBe(firstHandle);
});
