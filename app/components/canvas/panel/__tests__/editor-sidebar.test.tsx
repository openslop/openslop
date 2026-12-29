// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { EditorPanelProvider } from "../editor-panel-context";
import { EditorSidebar } from "../editor-sidebar";

let hasScript = true;
vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => hasScript,
}));
vi.mock("next/link", () => import("@/app/components/__tests__/_link"));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => ({ isBusy: () => true }),
}));
vi.mock("../assets-panel", () => ({ AssetsPanel: () => null }));
vi.mock("../canvas-history-panel", () => ({ CanvasHistoryPanel: () => null }));
vi.mock("../captions-panel", () => ({
	CaptionsPanel: () => "caption settings",
}));
vi.mock("../effects-panel", () => ({ EffectsPanel: () => null }));
vi.mock("../layout-panel", () => ({ LayoutPanel: () => null }));
vi.mock("../models-panel", () => ({ ModelsPanel: () => null }));
vi.mock("../project-panel", () => ({ ProjectPanel: () => null }));
vi.mock("../properties-panel", () => ({ PropertiesPanel: () => null }));
vi.mock("@/app/components/canvas/media/media-panel", () => ({
	MediaPanel: () => null,
}));
vi.mock("@/app/components/sloppy/sloppy-panel", () => ({
	SloppyPanel: () => null,
	NewChatButton: () => null,
}));
vi.mock("@/app/components/sloppy/sloppy-composer", () => ({
	SloppyComposer: () => null,
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

const open = () => {
	root = createRoot(container);
	return act(() =>
		root.render(
			<TooltipProvider>
				<EditorPanelProvider>
					<EditorSidebar />
				</EditorPanelProvider>
			</TooltipProvider>,
		),
	);
};

const openPanel = () => container.querySelector("h2")?.textContent;

afterEach(() => {
	hasScript = true;
	act(() => root.unmount());
});

describe("EditorSidebar", () => {
	it("opens a panel from the rail and closes it again", async () => {
		await open();

		await click('button[aria-label="Captions"]');
		expect(openPanel()).toBe("Captions");
		expect(container.textContent).toContain("caption settings");

		await click('button[aria-label="Close panel"]');
		expect(openPanel()).toBeUndefined();
		expect(container.textContent).not.toContain("caption settings");
	});

	it("opens an empty project on Sloppy, where the first prompt is answered", async () => {
		hasScript = false;

		await open();

		expect(openPanel()).toBe("Sloppy");
	});

	it("asks before going Home while media generates", async () => {
		await open();

		await click('a[aria-label="Home"]');

		expect(document.querySelector("[role=alertdialog]")).not.toBeNull();
	});
});
