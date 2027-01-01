// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	chooseMenuItem,
	chooseModel,
	openMenu,
	openSubmenu,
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

async function openEffort(picked: ModelRef) {
	render(picked);
	await openMenu("button");
	return openSubmenu("Effort");
}

describe("TextModelSelect", () => {
	it("names the model with the project's effort", () => {
		const trigger = render(OPUS);

		expect(trigger.textContent).toBe("Claude Opus 5.5 · High");
		expect(trigger.getAttribute("aria-label")).toBe(
			"Model: Claude Opus 5.5 (Anthropic), High effort",
		);
	});

	it("says what it sets on focus", () => {
		const trigger = render(OPUS);

		act(() => trigger.focus());

		expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
			"Model",
		);
	});

	it("shows medium when the model doesn't take the project's effort", () => {
		store.getState().setEffort("minimal");

		expect(render(OPUS).textContent).toBe("Claude Opus 5.5 · Medium");
	});

	it("offers only the levels the model takes", async () => {
		const levels = await openEffort(OPUS);

		expect(levels.map((row) => row.textContent)).toEqual([
			"Low",
			"Medium",
			"High",
			"Extra high",
		]);
	});

	it("offers Minimal for a model that takes it", async () => {
		const levels = await openEffort(HAIKU);

		expect(levels.map((row) => row.textContent)).toContain("Minimal");
	});

	it("saves a picked effort to the project and leaves the model alone", async () => {
		await openEffort(OPUS);
		await chooseMenuItem("Low");

		expect(store.getState().effort).toBe("low");
		expect(store.getState().models).toEqual({ text: OPUS });
	});

	it("checks only the picked model among its provider's models", async () => {
		render(OPUS);

		await openMenu("button");
		await openSubmenu("Anthropic");

		const checked = document.querySelectorAll('[aria-checked="true"]');
		expect(checked).toHaveLength(1);
		expect(checked[0].textContent).toContain(OPUS.model);
	});

	it("moves the project to the model picked", async () => {
		render(OPUS);

		await openMenu("button");
		await chooseModel("Anthropic", "Claude Haiku 4.5");

		expect(store.getState().models).toEqual({ text: HAIKU });
	});
});
