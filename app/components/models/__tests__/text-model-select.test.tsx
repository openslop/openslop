// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	chooseModel,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";
import type { ModelRef } from "@/lib/connectors/types";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { account, providerKey } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";

import { TextModelSelect } from "../text-model-select";

const OPUS = { provider: "anthropic", model: "Claude Opus 5.5" } as const;
const HAIKU = { provider: "anthropic", model: "Claude Haiku 4.5" } as const;

let root: Root | undefined;
let store: ProjectStore;

beforeEach(() => {
	store = createProjectStore();
	store.getState().setEffort("high");
});

afterEach(() => {
	act(() => root?.unmount());
	document.body.innerHTML = "";
});

function render(picked: ModelRef) {
	store.getState().updateModels({ text: picked });
	const container = document.body.appendChild(document.createElement("div"));
	root = createRoot(container);
	act(() =>
		root?.render(
			<ProjectStoreProvider store={store}>
				<AccountStoreProvider
					account={{ ...account, providerKeys: [providerKey("anthropic")] }}
				>
					<TooltipProvider>
						<TextModelSelect />
					</TooltipProvider>
				</AccountStoreProvider>
			</ProjectStoreProvider>,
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
		store.getState().setEffort("minimal");

		expect(render(OPUS).textContent).toBe("Claude Opus 5.5 · Medium");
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

		expect(store.getState().effort).toBe("low");
		expect(store.getState().models).toEqual({ text: OPUS });
	});

	it("moves the project to the model picked", async () => {
		render(OPUS);

		await openMenu("button");
		await chooseModel("Anthropic", "Claude Haiku 4.5");

		expect(store.getState().models).toEqual({ text: HAIKU });
	});
});
