import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createEditor, type Descendant } from "slate";
import { Slate, withReact } from "slate-react";
import type { ElementVersionStorage } from "@/lib/generation/history";

const untouched = () => Promise.reject(new Error("this test reads no history"));

/** Generation history storage for a test that never reads or writes it. */
export const noHistory: ElementVersionStorage = {
	read: untouched,
	write: untouched,
};

/** A canvas with no editable surface, as an asset dialog sees it. */
export function mountOnCanvas(children: Descendant[] = []) {
	const editor = withReact(createEditor());
	editor.defaultModels = () => ({});
	editor.children = children;
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	return {
		editor,
		render: (ui: ReactNode) =>
			act(() =>
				root.render(
					<Slate editor={editor} initialValue={editor.children}>
						{ui}
					</Slate>,
				),
			),
		unmount: () => {
			act(() => root.unmount());
			container.remove();
		},
	};
}

/** Clicks and lets the document change reach the components reading it. */
export const click = (selector: string) =>
	act(async () => {
		const target = document.body.querySelector<HTMLElement>(selector);
		if (!target) throw new Error(`nothing matches ${selector}`);
		target.click();
	});

export const clickButton = (name: string, within = "body") =>
	act(async () => {
		const button = Array.from(
			document.querySelectorAll<HTMLElement>(`${within} button`),
		).find(({ textContent }) => textContent === name);
		if (!button) throw new Error(`no button in ${within} reads ${name}`);
		button.click();
	});

/** Sends an event from the primary pointer at a point of the page. */
export const pointer = (
	target: Element,
	type: "pointerdown" | "pointermove" | "pointerup" | "pointerout",
	clientX: number,
	clientY = 0,
) =>
	act(() => {
		target.dispatchEvent(
			new PointerEvent(type, {
				bubbles: true,
				button: 0,
				pointerId: 1,
				clientX,
				clientY,
			}),
		);
	});

const itemsIn = (menu: ParentNode) =>
	Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'));

export const menuRows = () => itemsIn(document.body);

export const openMenu = (selector: string) =>
	act(async () => {
		const trigger = document.body.querySelector(selector);
		if (!trigger) throw new Error(`no menu opens from ${selector}`);
		trigger.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
		);
	});

/** The open menu's row that leads to the submenu `name`. */
export function submenuRow(name: string) {
	const row = menuRows().find(
		(item) =>
			item.hasAttribute("aria-haspopup") && item.textContent?.startsWith(name),
	);
	if (!row) throw new Error(`no submenu row starts with ${name}`);
	return row;
}

/** Opens a submenu the way the keyboard does, and returns its items. */
export async function openSubmenu(name: string) {
	const row = submenuRow(name);
	await act(async () => {
		row.focus();
		row.dispatchEvent(
			new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
		);
	});
	const submenu = document.getElementById(
		row.getAttribute("aria-controls") ?? "",
	);
	if (!submenu) throw new Error(`${name} opened no submenu`);
	return itemsIn(submenu);
}

/** Chooses the open menu's item that reads `item`, whatever badges sit beside it. */
export const chooseMenuItem = (item: string) =>
	act(async () => {
		const found = menuRows().find((row) =>
			[row, ...row.querySelectorAll("*")].some(
				({ textContent }) => textContent === item,
			),
		);
		if (!found) throw new Error(`no menu item reads ${item}`);
		found.click();
	});

/** Opens the ⋮ menu of the tile named `tile` and chooses each item in `path` in turn, through its submenus. */
export async function chooseTileMenuItem(tile: string, ...path: string[]) {
	await openMenu(`button[aria-label="More actions for ${tile}"]`);
	for (const item of path) await chooseMenuItem(item);
}

/** The labels of the items in the open menu. */
export const menuItems = () => menuRows().map((item) => item.textContent);

/** Picks a model from the open model menu, through its provider's submenu. */
export async function chooseModel(provider: string, model: string) {
	await chooseMenuItem(provider);
	await chooseMenuItem(model);
}

/** Types into a controlled field the way a browser reports it to React. */
export const type = (
	field: HTMLInputElement | HTMLTextAreaElement,
	value: string,
) =>
	act(async () => {
		const prototype = Object.getPrototypeOf(field) as object;
		Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(
			field,
			value,
		);
		field.dispatchEvent(new Event("input", { bubbles: true }));
	});
