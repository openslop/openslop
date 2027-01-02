// @vitest-environment happy-dom

import { act } from "react";
import { Editor, Transforms } from "slate";
import { afterEach, describe, expect, it, vi } from "vitest";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { content } from "@/lib/canvas/__tests__/_fixtures";
import { findAsset } from "@/lib/canvas/assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import { withNameRefs } from "@/lib/canvas/editor/with-name-refs";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import type { AssetElement } from "@/lib/canvas/types";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import {
	click,
	clickButton,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { AssetEditProvider } from "../named-asset/asset-edit-provider";
import { MentionEditable } from "../mention-editable";

vi.mock("../named-asset/image-asset-edit-dialog", () => ({
	ImageAssetEditDialog: () => null,
}));

let canvas: ReturnType<typeof mountOnCanvas>;

async function mountPrompt(text: string, assets: AssetElement[]) {
	canvas = mountOnCanvas([...assets, content("image", "i", text)]);
	withNameRefs(canvas.editor);
	await canvas.render(
		<GenerationQueueProvider initialState={{}} storage={noHistory}>
			<AssetEditProvider>
				<MentionEditable />
			</AssetEditProvider>
		</GenerationQueueProvider>,
	);
	await act(async () =>
		Transforms.select(canvas.editor, Editor.end(canvas.editor, [])),
	);
}

const mountCast = () =>
	mountPrompt("a portrait of @mi", [
		asset("asset_avatar", { name: "Mia" }),
		asset("asset_avatar", { name: "Milo" }),
		asset("asset_location", { name: "Mill" }),
	]);

afterEach(() => canvas.unmount());

const prompt = () => getElementBodyText(requireElement(canvas.editor, "i")[0]);

const press = (key: string, modifiers: KeyboardEventInit = {}) =>
	act(async () => {
		document.body.querySelector("[data-slate-editor]")?.dispatchEvent(
			new KeyboardEvent("keydown", {
				key,
				bubbles: true,
				cancelable: true,
				...modifiers,
			}),
		);
	});

const options = () => Array.from(document.querySelectorAll('[role="option"]'));

const highlighted = () =>
	document.querySelector('[role="option"][aria-selected="true"]')?.textContent;

const nameField = () =>
	document.querySelector<HTMLInputElement>('[role="dialog"] input')?.value;

describe("MentionEditable", () => {
	it("names the asset the arrow keys and Enter pick from the @ menu", async () => {
		await mountCast();

		await press("ArrowDown");
		await press("Enter");

		expect(prompt()).toBe("a portrait of {{Milo}}");
	});

	it("names the asset clicked in the @ menu", async () => {
		await mountCast();

		await click('[role="group"] [role="option"]');

		expect(prompt()).toBe("a portrait of {{Mia}}");
	});

	it("stays closed after Escape until another @ is typed", async () => {
		await mountCast();
		const type = (text: string) =>
			act(async () => Transforms.insertText(canvas.editor, text));

		await press("Escape");
		await type("l");
		expect(options()).toEqual([]);

		await type(" ");
		await type("@");
		expect(options()).not.toEqual([]);
	});

	it("leaves arrow keys held with a modifier to the prompt", async () => {
		await mountCast();

		await press("ArrowRight", { shiftKey: true });
		await press("ArrowRight", { ctrlKey: true });

		expect(highlighted()).toBe("Mia");
	});

	it("closes the @ menu on Escape, leaving what was typed", async () => {
		await mountCast();
		expect(options()).not.toEqual([]);

		await press("Escape");

		expect(options()).toEqual([]);
		expect(prompt()).toBe("a portrait of @mi");
	});

	it("narrows the typed search to one kind with the arrow keys or a click", async () => {
		await mountCast();

		await press("ArrowRight");
		await press("ArrowRight");
		expect(highlighted()).toBe("Mill");

		await clickButton("Characters");
		expect(highlighted()).toBe("Mia");
	});

	it("opens on a bare @ in a project with no assets, ready to create one", async () => {
		await mountPrompt("a portrait of @", []);

		expect(highlighted()).toBe("New asset");
	});

	it("creates an asset of the kind shown and names it where the @ was typed", async () => {
		await mountPrompt("a portrait of @Mara", []);

		await press("ArrowRight");
		await press("ArrowRight");
		await press("Enter");
		expect(nameField()).toBe("Mara");
		await clickButton("Create");

		expect(prompt()).toBe("a portrait of {{Mara}}");
		expect(
			findAsset(canvas.editor.children, "asset_location", "Mara"),
		).toBeDefined();
	});

	it("leaves the prompt as typed when the new asset is cancelled", async () => {
		await mountCast();

		await press("ArrowUp");
		await press("Enter");
		await click('[role="dialog"] [aria-label="Close"]');

		expect(nameField()).toBeUndefined();
		expect(options()).toEqual([]);
		expect(prompt()).toBe("a portrait of @mi");
	});
});
