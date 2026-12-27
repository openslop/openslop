// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { Editor, Transforms, type Descendant } from "slate";
import { Editable, ReactEditor, type RenderElementProps } from "slate-react";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { isContentElement } from "@/lib/canvas/guards";
import { TooltipProvider } from "@/components/ui/tooltip";
import { content } from "@/lib/canvas/__tests__/_fixtures";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import type { AssetResult } from "@/lib/connectors/types";
import { ElementPrompt } from "../element-input";
import { AssetEditProvider } from "../named-asset/asset-edit-provider";

let result: AssetResult | null = null;
vi.mock("../generate-controls-context", () => ({
	useGenerateControls: () => ({ result }),
}));

const upload = (imageUrl: string): AssetResult => ({
	imageUrl,
	durationSec: 0,
	uploaded: true,
});

const UNLOCK = "button";

let canvas: ReturnType<typeof mountOnCanvas>;

function mount(shown: AssetResult | null = null, assets: Descendant[] = []) {
	canvas = mountOnCanvas([...assets, content("image", "i", "a red fox")]);
	return show(shown);
}

function show(shown: AssetResult | null) {
	result = shown;
	const renderElement = ({
		attributes,
		children,
		element,
	}: RenderElementProps) => (
		<div {...attributes}>
			{isContentElement(element) ? (
				<ElementPrompt element={element}>{children}</ElementPrompt>
			) : (
				children
			)}
		</div>
	);
	return canvas.render(
		<TooltipProvider>
			<AssetEditProvider>
				<Editable renderElement={renderElement} />
			</AssetEditProvider>
		</TooltipProvider>,
	);
}

const lockedPrompt = () =>
	document.body.querySelector('[contenteditable="false"]');
const unlockButton = () =>
	Array.from(document.body.querySelectorAll(UNLOCK)).find(
		(button) => button.textContent === "Unlock",
	);

afterEach(() => canvas.unmount());

describe("ElementPrompt", () => {
	it("leaves a generated element's prompt editable, with no lock", async () => {
		await mount({ imageUrl: "fox.png", durationSec: 0 });

		expect(lockedPrompt()).toBeNull();
		expect(unlockButton()).toBeUndefined();
		expect(document.body.textContent).toContain("a red fox");
	});

	it("locks an uploaded element's prompt and says why", async () => {
		await mount(upload("fox.png"));

		expect(lockedPrompt()?.textContent).toContain("a red fox");
		expect(unlockButton()).toBeDefined();
	});

	it("unlocks for editing from the lock, with the caret at the prompt's end", async () => {
		await mount(upload("fox.png"));

		await click(UNLOCK);

		expect(lockedPrompt()).toBeNull();
		expect(unlockButton()).toBeUndefined();
		expect(canvas.editor.selection?.anchor).toEqual({
			path: [0, 0],
			offset: "a red fox".length,
		});
	});

	it("stays unlocked while the same upload re-renders", async () => {
		await mount(upload("fox.png"));
		await click(UNLOCK);

		await show(upload("fox.png"));

		expect(lockedPrompt()).toBeNull();
	});

	it("locks again when a different file is uploaded over the unlocked one", async () => {
		await mount(upload("fox.png"));
		await click(UNLOCK);

		await show(upload("wolf.png"));

		expect(lockedPrompt()).not.toBeNull();
		expect(unlockButton()).toBeDefined();
	});
});

describe("ElementPrompt's plugin toggles", () => {
	const STYLE = asset("asset_style", { text: "cinematic anime" });
	const CHIP = 'button[aria-label^="Art style"]';
	const chip = () => document.body.querySelector<HTMLElement>(CHIP);
	const editable = () =>
		document.body.querySelector<HTMLElement>("[data-slate-editor]");
	const openPrompt = () =>
		act(async () => {
			const { editor } = canvas;
			Transforms.select(
				editor,
				Editor.end(editor, [editor.children.length - 1]),
			);
			editable()?.focus();
		});

	it("hides the art style while the prompt is collapsed", async () => {
		await mount(null, [STYLE]);

		expect(chip()).toBeNull();
	});

	it("shows the art style in the box once the prompt is open", async () => {
		await mount(null, [STYLE]);

		await openPrompt();

		expect(chip()?.getAttribute("aria-label")).toBe("Art style: on");
	});

	it("shows nothing when no plugin would add anything", async () => {
		await mount();

		await openPrompt();

		expect(chip()).toBeNull();
	});

	it("hides the art style again once the prompt loses focus", async () => {
		await mount(null, [STYLE]);
		await openPrompt();

		await act(async () => editable()?.blur());

		expect(chip()).toBeNull();
	});

	it("lets go of the prompt's focus when its popover opens", async () => {
		await mount(null, [STYLE]);
		await openPrompt();
		await act(async () => chip()?.focus());

		await click(CHIP);

		expect(ReactEditor.isFocused(canvas.editor)).toBe(false);
	});

	it("keeps the prompt open while its popover is", async () => {
		await mount(null, [STYLE]);
		await openPrompt();

		await click(CHIP);

		expect(document.body.querySelector(".line-clamp-2")).toBeNull();
	});

	it("hands focus back to the prompt when the chip closes its popover", async () => {
		await mount(null, [STYLE]);
		await openPrompt();
		await click(CHIP);

		await act(async () => {
			chip()?.dispatchEvent(
				new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
			);
			chip()?.click();
		});
		await act(async () => new Promise((resolve) => setTimeout(resolve, 10)));

		expect(ReactEditor.isFocused(canvas.editor)).toBe(true);
	});

	it("shows nothing under the lock of an upload, which no prompt made", async () => {
		await mount(upload("fox.png"), [STYLE]);

		await openPrompt();

		expect(chip()).toBeNull();
	});
});
