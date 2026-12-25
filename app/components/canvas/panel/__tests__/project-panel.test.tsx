// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockTotalCost } = vi.hoisted(() => ({
	mockTotalCost: { current: undefined as number | undefined },
}));

vi.mock("@/lib/project/project-cost", () => ({
	useProjectCostUsd: () => mockTotalCost.current,
}));

import { TooltipProvider } from "@/components/ui/tooltip";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { languageLabel } from "@/lib/project/language";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { getTemplate } from "@/lib/templates/templates";
import { ProjectPanel } from "../project-panel";

let canvas: ReturnType<typeof mountOnCanvas> | undefined;
beforeEach(() => {
	mockTotalCost.current = undefined;
});
afterEach(() => canvas?.unmount());

const renderPanel = (store = createProjectStore()) => {
	canvas = mountOnCanvas();
	return canvas.render(
		<ProjectProvider
			projectId="project-1"
			initialScript=""
			initialConversation={{ id: "c1", messages: [] }}
		>
			<ProjectStoreProvider store={store}>
				<TooltipProvider>
					<ProjectPanel />
				</TooltipProvider>
			</ProjectStoreProvider>
		</ProjectProvider>,
	);
};

const triggers = () =>
	Array.from(
		document.body.querySelectorAll<HTMLButtonElement>(
			"button:not([role=radio])",
		),
	);

const YOLO_ON = '[aria-label="YOLO mode on"]';
const YOLO_OFF = '[aria-label="YOLO mode off"]';

const isPicked = (selector: string) =>
	document.body.querySelector(selector)?.getAttribute("aria-checked") ===
	"true";

describe("ProjectPanel", () => {
	it("shows the script settings, none of them changeable here", async () => {
		const store = createProjectStore();
		store.getState().updateScriptSettings({
			language: "fr",
			template: "sleep-story",
		});

		await renderPanel(store);

		const names = triggers().map((trigger) =>
			trigger.getAttribute("aria-label"),
		);
		expect(names).toContain(`Language: ${languageLabel("fr")}`);
		expect(names).toContain(`Template: ${getTemplate("sleep-story").name}`);
		expect(triggers()).toHaveLength(4);
		expect(
			triggers().every(
				(trigger) => trigger.getAttribute("aria-disabled") === "true",
			),
		).toBe(true);
	});

	it("turns YOLO mode off and on for the project, starting on", async () => {
		const store = createProjectStore();
		await renderPanel(store);

		expect(isPicked(YOLO_ON)).toBe(true);
		await click(YOLO_OFF);
		expect(store.getState().yoloMode).toBe(false);
		expect(isPicked(YOLO_OFF)).toBe(true);
		await click(YOLO_ON);
		expect(store.getState().yoloMode).toBe(true);
	});

	it("reads an unset template as none", async () => {
		await renderPanel();

		expect(document.body.textContent).toContain("None");
	});

	it("shimmers the cost until it loads", async () => {
		await renderPanel();

		const cost = document.body.querySelector('[data-slot="badge"]');
		expect(cost?.querySelector('[data-slot="skeleton"]')).not.toBeNull();
	});

	it("shows what the project has spent", async () => {
		mockTotalCost.current = 0.42;
		await renderPanel();

		const cost = document.body.querySelector('[data-slot="badge"]');
		expect(cost?.textContent).toContain("$0.42");
	});
});
