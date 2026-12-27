// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import type { Descendant } from "slate";
import { Editable, ReactEditor, type RenderElementProps } from "slate-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { content } from "@/lib/canvas/__tests__/_fixtures";
import { isContentElement } from "@/lib/canvas/guards";
import type { ContentElement } from "@/lib/canvas/types";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { ElementInput } from "../element-input";
import { AssetEditProvider } from "../named-asset/asset-edit-provider";
import { usePluginToggles } from "../plugin-toggles";

const STYLE = asset("asset_style", { text: "cinematic anime" });
const CHIP = 'button[aria-label^="Art style"]';

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

function PromptWithToggles({
	element,
	children,
}: {
	element: ContentElement;
	children: React.ReactNode;
}) {
	return (
		<ElementInput element={element} footer={usePluginToggles(element)}>
			{children}
		</ElementInput>
	);
}

const renderElement = ({
	attributes,
	children,
	element,
}: RenderElementProps) => (
	<div {...attributes}>
		{isContentElement(element) ? (
			<PromptWithToggles element={element}>{children}</PromptWithToggles>
		) : (
			children
		)}
	</div>
);

async function mount(assets: Descendant[] = [STYLE]) {
	canvas = mountOnCanvas([...assets, content("image", "i", "a red fox")]);
	await canvas.render(
		<TooltipProvider>
			<AssetEditProvider>
				<Editable renderElement={renderElement} />
			</AssetEditProvider>
		</TooltipProvider>,
	);
	await act(async () =>
		document.body.querySelector<HTMLElement>("[data-slate-editor]")?.focus(),
	);
}

const chip = () => document.body.querySelector<HTMLElement>(CHIP);

describe("usePluginToggles", () => {
	it("shows nothing when no plugin would add anything", async () => {
		await mount([]);

		expect(chip()).toBeNull();
	});

	it("lets go of the prompt's focus when its popover opens", async () => {
		await mount();
		await act(async () => chip()?.focus());

		await click(CHIP);

		expect(ReactEditor.isFocused(canvas.editor)).toBe(false);
	});

	it("hands focus back to the prompt when the chip closes its popover", async () => {
		await mount();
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
});
