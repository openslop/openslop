// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { Editable, type RenderElementProps } from "slate-react";
import type { ContentElement } from "@/lib/canvas/types";
import { isContentElement } from "@/lib/canvas/guards";
import { TooltipProvider } from "@/components/ui/tooltip";
import { content } from "@/lib/canvas/__tests__/_fixtures";
import {
	click,
	inProject,
	mountOnCanvas,
} from "@/app/components/canvas/__tests__/_mount";
import { asset } from "@/lib/canvas/__tests__/_assets";
import type { Descendant } from "slate";
import { AssetEditProvider } from "../named-asset/asset-edit-provider";
import type { AssetResult } from "@/lib/connectors/types";
import { ElementPrompt } from "../element-input";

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
		inProject(
			<TooltipProvider>
				<AssetEditProvider>
					<Editable renderElement={renderElement} />
				</AssetEditProvider>
			</TooltipProvider>,
		),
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

describe("ElementPrompt's prompt additions", () => {
	const STYLE = asset("asset_style", { text: "cinematic anime" });
	const chip = () =>
		document.body.querySelector<HTMLElement>('button[aria-label^="Art style"]');
	const image = () => canvas.editor.children.at(-1) as ContentElement;

	it("shows nothing when no plugin adds to the prompt", async () => {
		await mount();

		expect(chip()).toBeNull();
	});

	it("marks the art style as added, by the plugin's label", async () => {
		await mount(null, [STYLE]);

		expect(chip()?.getAttribute("aria-label")).toBe(
			"Art style, added to the prompt",
		);
	});

	it("shows the added text and excludes it from this element alone", async () => {
		await mount(null, [STYLE]);

		await click('button[aria-label^="Art style"]');
		expect(document.body.textContent).toContain("cinematic anime");
		await click('[role="switch"]');

		expect(image().generationAttributes).toMatchObject({
			excludedAdditions: "art-style",
		});
		expect(chip()?.getAttribute("aria-label")).toBe(
			"Art style, excluded from the prompt",
		);
	});

	it("shows nothing under the lock of an upload, which no prompt made", async () => {
		await mount(upload("fox.png"), [STYLE]);
		expect(chip()).toBeNull();

		await click(UNLOCK);

		expect(chip()).not.toBeNull();
	});

	it("adds it back when switched on again", async () => {
		await mount(null, [STYLE]);
		await click('button[aria-label^="Art style"]');
		await click('[role="switch"]');

		await click('[role="switch"]');

		expect(image().generationAttributes).not.toHaveProperty(
			"excludedAdditions",
		);
	});
});
