// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Editable, type RenderElementProps } from "slate-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset } from "@/lib/canvas/__tests__/_assets";
import type { ContentElement } from "@/lib/canvas/types";
import { animateImagePrompt } from "@/lib/script/refine/animate-prompt";
import { content, scene } from "@/app/components/canvas/__tests__/_fixtures";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { AnimateButton } from "../animate-button";

const send = vi.fn();
let sloppyBusy = false;
vi.mock("@/app/components/sloppy/sloppy-provider", () => ({
	useSloppy: () => ({ send, loading: sloppyBusy }),
}));
vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));
vi.mock("../generate-controls-context", () => ({
	useGenerateControls: () => ({ result: null, job: null }),
}));

const TARGET = content("image", "lighthouse", "a lighthouse at dusk");

function renderElement({ attributes, children, element }: RenderElementProps) {
	return (
		<div {...attributes}>
			{element.id === TARGET.id && (
				<div contentEditable={false}>
					<AnimateButton element={element as ContentElement} />
				</div>
			)}
			{children}
		</div>
	);
}

let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(() => {
	send.mockClear();
	sloppyBusy = false;
});

afterEach(() => canvas.unmount());

const open = () => {
	canvas = mountOnCanvas([
		asset("asset_style", { text: "noir" }),
		asset("asset_avatar", { name: "Mia" }),
		scene([content("image", "harbor", "a harbor")], "s1"),
		scene([TARGET], "s2"),
	]);
	return canvas.render(
		<TooltipProvider>
			<EditorPanelProvider>
				<Editable renderElement={renderElement} />
			</EditorPanelProvider>
		</TooltipProvider>,
	);
};

describe("AnimateButton", () => {
	it("asks Sloppy to animate the image of the scene it sits in", async () => {
		await open();

		await click('button[aria-label="Animate"]');

		expect(send).toHaveBeenCalledExactlyOnceWith(animateImagePrompt(2));
	});

	it("starts no second Sloppy turn while one is running", async () => {
		sloppyBusy = true;
		await open();

		await click('button[aria-label="Animate"]');

		expect(send).not.toHaveBeenCalled();
	});
});
