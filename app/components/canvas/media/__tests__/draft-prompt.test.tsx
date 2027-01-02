// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { Transforms } from "slate";
import { withHistory } from "slate-history";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { findAsset } from "@/lib/canvas/assets";
import { updateElementText } from "@/lib/canvas/editor-ops";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { useAsset } from "@/lib/canvas/use-assets";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { AssetEditProvider } from "@/app/components/canvas/elements/named-asset/asset-edit-provider";
import { DraftPrompt } from "../draft-prompt";

vi.hoisted(() => {
	// happy-dom lacks getTargetRanges, which Slate needs to listen for beforeinput.
	Object.assign(InputEvent.prototype, { getTargetRanges: () => [] });
});

vi.mock(
	"@/app/components/canvas/elements/named-asset/character-edit-dialog",
	() => ({ CharacterEditDialog: () => null }),
);

const DRAFT = "asset_media_image";

function Prompt() {
	const draft = useAsset(DRAFT);
	return draft && <DraftPrompt draft={draft} />;
}

let canvas: ReturnType<typeof mountOnCanvas>;

const box = () => {
	const editable = document.body.querySelector<HTMLElement>(
		'[aria-label="Prompt"]',
	);
	if (!editable) throw new Error("the prompt box is missing");
	return editable;
};

const draftText = () => {
	const draft = findAsset(canvas.editor.children, DRAFT);
	return draft && getElementBodyText(draft);
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

function placeCaretAtEnd(editable: HTMLElement) {
	const text = editable.querySelector("[data-slate-string]")?.firstChild;
	if (!text?.textContent) throw new Error("the prompt box has no text");
	editable.focus();
	document.getSelection()?.collapse(text, text.textContent.length);
	document.dispatchEvent(new Event("selectionchange"));
}

async function pressEnter(isComposing: boolean) {
	const editable = box();
	placeCaretAtEnd(editable);
	editable.dispatchEvent(
		new KeyboardEvent("keydown", { key: "Enter", isComposing, bubbles: true }),
	);
	await settle();
}

/** A keystroke as the browser delivers it: React reads `window.event` and renders at once. */
async function typeKey(data: string) {
	const editable = box();
	placeCaretAtEnd(editable);
	const event = new InputEvent("input", { inputType: "insertText", data });
	Object.defineProperty(window, "event", {
		configurable: true,
		get: () => event,
	});
	editable.dispatchEvent(
		new InputEvent("beforeinput", {
			inputType: "insertText",
			data,
			bubbles: true,
			cancelable: true,
		}),
	);
	editable.dispatchEvent(
		new InputEvent("input", { inputType: "insertText", data, bubbles: true }),
	);
	await settle();
	Object.defineProperty(window, "event", {
		configurable: true,
		get: () => undefined,
	});
	await settle();
}

beforeEach(async () => {
	canvas = mountOnCanvas([asset(DRAFT)]);
	canvas.render(
		<TooltipProvider>
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<AssetEditProvider>
					<Prompt />
				</AssetEditProvider>
			</GenerationQueueProvider>
		</TooltipProvider>,
	);
	await act(settle);
	Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

afterEach(() => {
	Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
	canvas.unmount();
});

describe("DraftPrompt", () => {
	it("shows the art style in the box and switches it off and on for the canvas draft", async () => {
		const button = 'button[aria-label^="Art style"]';
		await act(async () =>
			Transforms.insertNodes(
				canvas.editor,
				asset("asset_style", { text: "cinematic anime" }),
				{ at: [0] },
			),
		);
		const label = () => box().querySelector(button)?.getAttribute("aria-label");
		const attributes = () =>
			findAsset(canvas.editor.children, DRAFT)?.generationAttributes;
		expect(label()).toBe("Art style: on");

		await click(button);
		expect(document.body.textContent).toContain("cinematic anime");
		await click('[role="switch"]');
		expect(attributes()).toMatchObject({ disabledPlugins: "art-style" });
		expect(label()).toBe("Art style: off");

		await click('[role="switch"]');
		expect(attributes()).not.toHaveProperty("disabledPlugins");
	});

	it("keeps the box and its focus while every keystroke lands in the draft", async () => {
		const typedInto = box();

		for (const key of ["a", "b", "c"]) await typeKey(key);

		expect(draftText()).toBe("abc");
		expect(box()).toBe(typedInto);
		expect(document.activeElement).toBe(typedInto);
	});

	it("names an asset created from its @ menu", async () => {
		for (const key of "@Mia") await typeKey(key);

		await click('[role="option"]');
		await click('button[type="submit"]');
		await settle();

		expect(draftText()).toBe("{{Mia}}");
		expect(box().textContent).toContain("Mia");
	});

	it("keeps what was typed when the script's last edit is undone", async () => {
		const script = withHistory(canvas.editor);
		await typeKey("a");

		script.undo();
		await settle();

		expect(draftText()).toBe("a");
	});

	it("starts a new line on Enter", async () => {
		await typeKey("a");
		await pressEnter(false);

		expect(draftText()).toBe("a\n");
	});

	it("leaves the prompt alone while Enter confirms an input method's word", async () => {
		await typeKey("a");
		await pressEnter(true);

		expect(draftText()).toBe("a");
	});

	it("rebuilds the box with a prompt set from outside", async () => {
		const before = box();
		const draft = findAsset(canvas.editor.children, DRAFT);
		if (!draft) throw new Error("the draft is missing");

		updateElementText(canvas.editor, draft.id, "a red fox");
		await settle();

		expect(box()).not.toBe(before);
		expect(box().textContent).toContain("a red fox");
	});
});
