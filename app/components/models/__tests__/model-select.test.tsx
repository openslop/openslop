// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	chooseMenuItem,
	menuItems,
	openMenu,
	openMenuItems,
	openSubmenu,
	submenuRow,
} from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ModelRef, Provider } from "@/lib/connectors/types";

const keyed = new Set<Provider>();

vi.mock("../use-provider-keys", () => {
	const keyFor = (provider: Provider) =>
		keyed.has(provider) ? { provider } : null;
	return { useProviderKeyLookup: () => keyFor };
});

import { ModelSelect } from "../model-select";

let root: Root | undefined;

afterEach(() => {
	act(() => root?.unmount());
	document.body.innerHTML = "";
	keyed.clear();
});

/** Opens a captions picker by default, served today by OpenSlop, Cartesia and ElevenLabs. */
async function openPicker(value: ModelRef, footer?: ReactNode) {
	const onChange = vi.fn();
	const container = document.body.appendChild(document.createElement("div"));
	root = createRoot(container);
	act(() =>
		root?.render(
			<TooltipProvider>
				<ModelSelect
					type="captions"
					value={value}
					onChange={onChange}
					footer={footer}
				>
					<button type="button">Pick</button>
				</ModelSelect>
			</TooltipProvider>,
		),
	);
	await openMenu("button");
	return onChange;
}

const isChecked = (row: HTMLElement) =>
	Boolean(row.firstElementChild?.querySelector(".icon"));

describe("ModelSelect", () => {
	it("marks the provider of the selected model, without opening it", async () => {
		keyed.add("openslop");
		keyed.add("elevenlabs");
		await openPicker({ provider: "elevenlabs", model: "Scribe v3" });

		expect(isChecked(submenuRow("ElevenLabs"))).toBe(true);
		expect(isChecked(submenuRow("OpenSlop"))).toBe(false);
	});

	it("opens a provider into its models, each read out whole", async () => {
		keyed.add("openslop");
		keyed.add("cartesia");
		const onChange = await openPicker({
			provider: "openslop",
			model: "Scribe v3",
		});

		const rows = await openSubmenu("Cartesia");
		expect(rows).toHaveLength(1);
		expect(rows[0]?.textContent).toContain("Ink Whisper");
		expect(rows[0]?.hasAttribute("aria-label")).toBe(false);

		act(() => rows[0]?.click());
		expect(onChange).toHaveBeenCalledWith({
			provider: "cartesia",
			model: "Ink Whisper",
		});
	});

	it("reads out which model is picked", async () => {
		keyed.add("openslop");
		keyed.add("cartesia");
		await openPicker({ provider: "cartesia", model: "Ink Whisper" });

		const [row] = await openSubmenu("Cartesia");
		expect(row?.getAttribute("role")).toBe("menuitemradio");
		expect(row?.getAttribute("aria-checked")).toBe("true");
	});

	it("lists only providers with a key, and never offers to connect one", async () => {
		keyed.add("openslop");
		keyed.add("cartesia");
		await openPicker({ provider: "openslop", model: "Scribe v3" });

		expect(
			openMenuItems()
				.filter((row) => row.hasAttribute("aria-haspopup"))
				.map((row) => row.textContent),
		).toEqual(["OpenSlop", "Cartesia"]);
		expect(document.body.textContent).not.toContain("Connect");
	});

	it("ends with Configure models, the only row when nothing is connected", async () => {
		await openPicker({ provider: "openslop", model: "Scribe v3" });

		expect(menuItems()).toEqual(["Configure models"]);
		await chooseMenuItem("Configure models");
		expect(window.location.search).toBe("?settings=models");
	});

	it("groups the models under their provider when only one provider is connected", async () => {
		keyed.add("openslop");
		const onChange = await openPicker({
			provider: "openslop",
			model: "Scribe v3",
		});

		const rows = openMenuItems();
		expect(rows.map((row) => row.textContent)).toEqual([
			"OpenSlop",
			"Configure models",
		]);
		expect(rows.filter((row) => row.hasAttribute("aria-haspopup"))).toEqual([
			submenuRow("OpenSlop"),
		]);
		expect(rows.map(isChecked)).toEqual([true, false]);

		const models = await openSubmenu("OpenSlop");
		expect(models.map((row) => row.getAttribute("aria-checked"))).toEqual([
			"true",
		]);

		act(() => models[0]?.click());
		expect(onChange).toHaveBeenCalledWith({
			provider: "openslop",
			model: "Scribe v3",
		});
	});

	it("puts the caller's rows between the providers and Configure models", async () => {
		keyed.add("openslop");
		await openPicker(
			{ provider: "openslop", model: "Scribe v3" },
			<div role="menuitem">Effort</div>,
		);

		expect(menuItems()).toEqual(["OpenSlop", "Effort", "Configure models"]);
	});
});
