// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { storageOf } from "@/lib/generation/__tests__/_history";
import type { SaveProjectInput } from "@/lib/project/api";
import { AUTOSAVE_DEBOUNCE_MS } from "@/lib/project/autosave";
import { EmptyProject } from "@/lib/project/__tests__/_empty-project";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { CanvasEmptyState } from "../canvas-empty-state";
import { CanvasProviders } from "../canvas-providers";
import { MediaPanel } from "../media/media-panel";
import { chooseMenuItem, openMenu } from "./_mount";

vi.hoisted(() => {
	// happy-dom lacks getTargetRanges, which Slate needs to listen for beforeinput.
	Object.assign(InputEvent.prototype, { getTargetRanges: () => [] });
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("@/app/components/sloppy/agent-bridge", () => ({
	AgentBridge: () => null,
}));

const saveProject = vi.hoisted(() =>
	vi.fn(async (_id: string, _input: SaveProjectInput) => {}),
);
vi.mock("@/lib/project/api", async (original) => ({
	...(await original<typeof import("@/lib/project/api")>()),
	saveProject,
}));
vi.mock("@/lib/project/canvas-version-storage", () => ({
	canvasVersionStorage: () => ({
		create: async () => ({ id: "v1", updatedAt: "2026-12-01" }),
	}),
}));

const page = document.body.appendChild(document.createElement("div"));
let root: Root;
beforeEach(() => {
	vi.useFakeTimers();
	root = createRoot(page);
});
afterEach(() => act(() => root.unmount()));

const openEmptyProject = (children: ReactNode) =>
	act(async () =>
		root.render(
			<TooltipProvider>
				<GenerationQueueProvider initialState={{}} storage={storageOf()}>
					<ProjectStoreProvider store={createProjectStore()}>
						<EmptyProject>
							<AccountStoreProvider account={account}>
								<CanvasProviders>{children}</CanvasProviders>
							</AccountStoreProvider>
						</EmptyProject>
					</ProjectStoreProvider>
				</GenerationQueueProvider>
			</TooltipProvider>,
		),
	);

const addSound = async () => {
	await openMenu('button[aria-label="Add element"]');
	await chooseMenuItem("Sound");
};

describe("CanvasProviders", () => {
	it("saves the first element added to an empty project", async () => {
		await openEmptyProject(<CanvasEmptyState />);

		await addSound();
		await act(() => vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS));

		expect(saveProject.mock.lastCall?.[1].script).toContain("<sound");
	});

	it("takes back the last edit on the undo shortcut with the focus outside the script", async () => {
		await openEmptyProject(<CanvasEmptyState />);
		await addSound();
		expect(page.textContent).not.toContain("No elements yet");

		const undo = new KeyboardEvent("keydown", { ctrlKey: true, bubbles: true });
		Object.defineProperty(undo, "which", { value: "Z".charCodeAt(0) });
		await act(async () => document.body.dispatchEvent(undo));

		expect(page.textContent).toContain("No elements yet");
	});

	it("gives a new project a draft to generate media from", async () => {
		await openEmptyProject(<MediaPanel />);

		expect(page.querySelector('[aria-label="Prompt"]')).not.toBeNull();
	});
});
