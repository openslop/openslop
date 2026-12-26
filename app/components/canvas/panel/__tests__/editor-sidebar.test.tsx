// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LeaveConfirmProvider } from "@/app/components/leave-confirm-provider";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { EditorPanelProvider, useEditorPanel } from "../editor-panel-context";
import { EditorSidebar } from "../editor-sidebar";
import {
	PINNED_PANEL_KEYS,
	RAIL_PANEL_GROUPS,
	type PanelKey,
} from "../panel-keys";

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));
vi.mock("next/link", () => import("@/app/components/__tests__/_link"));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => ({ isBusy: () => true }),
}));
vi.mock("../assets-panel", () => ({ AssetsPanel: () => null }));
vi.mock("../canvas-history-panel", () => ({ CanvasHistoryPanel: () => null }));
vi.mock("../captions-panel", () => ({ CaptionsPanel: () => null }));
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
}));
vi.mock("@/app/components/sloppy/sloppy-composer", () => ({
	SloppyComposer: () => null,
}));

const PANEL_KEYS: PanelKey[] = [
	...RAIL_PANEL_GROUPS.flat(),
	...PINNED_PANEL_KEYS,
];

type Panel = ReturnType<typeof useEditorPanel>;
let panel: Panel;
function Reader({ onRead }: { onRead: (panel: Panel) => void }) {
	onRead(useEditorPanel());
	return null;
}

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

const closeButton = () =>
	container.querySelector<HTMLButtonElement>(
		'button[aria-label="Close panel"]',
	);
const pressedRailItems = () =>
	container.querySelectorAll('nav[aria-label="Panels"] [aria-pressed="true"]');

beforeEach(() => {
	root = createRoot(container);
	act(() =>
		root.render(
			<TooltipProvider>
				<EditorPanelProvider>
					<LeaveConfirmProvider>
						<EditorSidebar />
					</LeaveConfirmProvider>
					<Reader onRead={(read) => (panel = read)} />
				</EditorPanelProvider>
			</TooltipProvider>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

describe("EditorSidebar close button", () => {
	it.each(PANEL_KEYS)("closes the %s panel", (key) => {
		act(() => panel.setActive(key));
		expect(pressedRailItems()).toHaveLength(1);

		act(() => closeButton()?.click());

		expect(panel.active).toBeNull();
		expect(container.querySelector("h2")).toBeNull();
		expect(pressedRailItems()).toHaveLength(0);
	});
});

describe("EditorSidebar Home", () => {
	it("asks before leaving while media generates", async () => {
		await click('a[aria-label="Home"]');

		expect(document.querySelector("[role=alertdialog]")).not.toBeNull();
	});
});
