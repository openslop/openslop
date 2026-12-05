// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ModelRef, ReasoningLevel } from "@/lib/connectors/types";

const project = {
	reasoning: "high" as ReasoningLevel,
	setReasoning: vi.fn(),
	updateModels: vi.fn(),
};
let model: ModelRef;

vi.mock("@/lib/project/use-project", () => ({
	useProject: (select: (state: typeof project) => unknown) => select(project),
}));
vi.mock("@/lib/connectors/use-default-models", () => ({
	useDefaultModels: () => ({ llm: model }),
}));
vi.mock("../use-provider-keys", () => ({
	useProviderKeyLookup: () => () => ({ provider: "anthropic" }),
}));
vi.mock("@/lib/settings/use-settings", () => ({
	useSettings: () => ({ open: vi.fn() }),
}));

import { TextModelSelect } from "../text-model-select";

const OPUS = { provider: "anthropic", model: "Claude Opus 5.5" } as const;
const HAIKU = { provider: "anthropic", model: "Claude Haiku 4.5" } as const;

let root: Root | undefined;

afterEach(() => {
	act(() => root?.unmount());
	document.body.innerHTML = "";
	project.reasoning = "high";
	vi.clearAllMocks();
});

function render(picked: ModelRef) {
	model = picked;
	const container = document.body.appendChild(document.createElement("div"));
	root = createRoot(container);
	act(() =>
		root?.render(
			<TooltipProvider>
				<TextModelSelect />
			</TooltipProvider>,
		),
	);
	const trigger = container.querySelector("button");
	if (!trigger) throw new Error("no trigger");
	return trigger;
}

const menuRows = (menu: ParentNode = document.body) =>
	Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'));

function openEffort(picked: ModelRef) {
	const trigger = render(picked);
	act(() => {
		trigger.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
		);
	});
	const row = menuRows().find((item) => item.textContent?.startsWith("Effort"));
	if (!row) throw new Error("no Effort row");
	act(() => {
		row.focus();
		row.dispatchEvent(
			new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
		);
	});
	const id = row.getAttribute("aria-controls");
	const submenu = id && document.getElementById(id);
	if (!submenu) throw new Error("no Effort submenu");
	return { row, levels: menuRows(submenu) };
}

describe("TextModelSelect", () => {
	it("names the model with the project's effort", () => {
		const trigger = render(OPUS);

		expect(trigger.textContent).toBe("Claude Opus 5.5 · High");
		expect(trigger.getAttribute("aria-label")).toBe(
			"Model: Claude Opus 5.5 (Anthropic), High effort",
		);
	});

	it("shows medium when the model doesn't take the project's effort", () => {
		project.reasoning = "minimal";

		expect(render(OPUS).textContent).toBe("Claude Opus 5.5 · Medium");
	});

	it("sets Effort apart above Configure models", () => {
		openEffort(OPUS);

		expect(
			menuRows()
				.map((row) => row.textContent)
				.filter((text) => text === "EffortHigh" || text === "Configure models"),
		).toEqual(["EffortHigh", "Configure models"]);
	});

	it("offers only the levels the model takes", () => {
		expect(openEffort(OPUS).levels.map((row) => row.textContent)).toEqual([
			"Low",
			"Medium",
			"High",
			"Extra high",
		]);
	});

	it("offers Minimal for a model that takes it", () => {
		expect(openEffort(HAIKU).levels.map((row) => row.textContent)).toContain(
			"Minimal",
		);
	});

	it("saves a picked effort to the project and leaves the model alone", () => {
		const low = openEffort(OPUS).levels.find(
			(row) => row.textContent === "Low",
		);
		act(() => low?.click());

		expect(project.setReasoning).toHaveBeenCalledWith("low");
		expect(project.updateModels).not.toHaveBeenCalled();
	});
});
