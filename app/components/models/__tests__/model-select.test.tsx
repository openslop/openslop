// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ModelPin } from "@/lib/connectors/models";
import type { ConnectorType, Provider } from "@/lib/connectors/types";

const keyed = new Set<Provider>();
const openSettings = vi.fn();

vi.mock("../use-provider-keys", () => {
	const keyFor = (provider: Provider) =>
		keyed.has(provider) ? { provider } : null;
	return { useProviderKeyLookup: () => keyFor };
});

vi.mock("@/lib/settings/use-settings", () => ({
	useSettings: () => ({ open: openSettings }),
}));

import { ModelSelect } from "../model-select";

let root: Root | undefined;

afterEach(() => {
	act(() => root?.unmount());
	document.body.innerHTML = "";
	keyed.clear();
});

/** Opens a speech-to-text picker by default, served today by OpenSlop, Cartesia and ElevenLabs. */
function openPicker(value: ModelPin, type: ConnectorType = "stt") {
	const onChange = vi.fn();
	const container = document.body.appendChild(document.createElement("div"));
	root = createRoot(container);
	act(() =>
		root?.render(
			<TooltipProvider>
				<ModelSelect type={type} value={value} onChange={onChange}>
					<button type="button">Pick</button>
				</ModelSelect>
			</TooltipProvider>,
		),
	);
	const trigger = container.querySelector("button");
	act(() => {
		trigger?.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
		);
	});
	return onChange;
}

const menuRows = (menu: ParentNode = document.body) =>
	Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'));

const providerRow = (name: string, menu: ParentNode = document.body) => {
	const row = menuRows(menu).find(
		(item) =>
			item.hasAttribute("aria-haspopup") && item.textContent?.startsWith(name),
	);
	if (!row) throw new Error(`no provider row ${name}`);
	return row;
};

/** Opens a provider's submenu the way the keyboard does, and returns its rows. */
function openProvider(name: string, menu: ParentNode = document.body) {
	const row = providerRow(name, menu);
	act(() => {
		row.focus();
		row.dispatchEvent(
			new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
		);
	});
	const id = row.getAttribute("aria-controls");
	const submenu = id && document.getElementById(id);
	if (!submenu) throw new Error(`no submenu for ${name}`);
	return menuRows(submenu);
}

const isChecked = (row: HTMLElement) =>
	Boolean(row.firstElementChild?.querySelector(".icon"));

describe("ModelSelect", () => {
	it("lists the providers first, in catalog order", () => {
		for (const provider of ["openslop", "cartesia", "elevenlabs"] as const)
			keyed.add(provider);
		openPicker({ provider: "openslop", model: "Scribe v3" });

		expect(
			menuRows()
				.filter((row) => row.hasAttribute("aria-haspopup"))
				.map((row) => row.textContent),
		).toEqual(["OpenSlop", "Cartesia", "ElevenLabs"]);
	});

	it("marks the provider of the selected model, without opening it", () => {
		keyed.add("openslop");
		keyed.add("elevenlabs");
		openPicker({ provider: "elevenlabs", model: "Scribe v3" });

		expect(isChecked(providerRow("ElevenLabs"))).toBe(true);
		expect(isChecked(providerRow("OpenSlop"))).toBe(false);
	});

	it("opens a provider into its models, each read out with its provider", () => {
		keyed.add("openslop");
		keyed.add("cartesia");
		const onChange = openPicker({ provider: "openslop", model: "Scribe v3" });

		const rows = openProvider("Cartesia");
		expect(rows.map((row) => row.getAttribute("aria-label"))).toEqual([
			"Ink Whisper (Cartesia)",
		]);

		act(() => rows[0]?.click());
		expect(onChange).toHaveBeenCalledWith({
			provider: "cartesia",
			model: "Ink Whisper",
		});
	});

	it("reads out which model is picked", () => {
		keyed.add("openslop");
		keyed.add("cartesia");
		openPicker({ provider: "cartesia", model: "Ink Whisper" });

		const [row] = openProvider("Cartesia");
		expect(row?.getAttribute("role")).toBe("menuitemradio");
		expect(row?.getAttribute("aria-checked")).toBe("true");
	});

	it("lists only providers with a key, and never offers to connect one", () => {
		keyed.add("openslop");
		keyed.add("cartesia");
		openPicker({ provider: "openslop", model: "Scribe v3" });

		expect(
			menuRows()
				.filter((row) => row.hasAttribute("aria-haspopup"))
				.map((row) => row.textContent),
		).toEqual(["OpenSlop", "Cartesia"]);
		expect(document.body.textContent).not.toContain("Connect");
	});

	it("ends with Configure models, the only row when nothing is connected", () => {
		openPicker({ provider: "openslop", model: "Scribe v3" });

		expect(menuRows().map((row) => row.textContent)).toEqual([
			"Configure models",
		]);
		act(() => menuRows()[0]?.click());
		expect(openSettings).toHaveBeenCalledWith("models");
	});

	it("lists the models directly when only one provider is connected", () => {
		keyed.add("openslop");
		openPicker({ provider: "openslop", model: "Scribe v3" });

		const rows = menuRows();
		expect(rows.some((row) => row.hasAttribute("aria-haspopup"))).toBe(false);
		expect(rows.map((row) => row.textContent)).toEqual([
			expect.stringContaining("Scribe v3"),
			"Configure models",
		]);
		expect(rows.map(isChecked)).toEqual([true, false]);
	});

	describe("for a text model", () => {
		const OPUS = { provider: "openslop", model: "Claude Opus 5.5" } as const;

		const openOpus = (value: ModelPin) => {
			keyed.add("openslop");
			const onChange = openPicker(value, "llm");
			return { onChange, levels: openProvider("Claude Opus 5.5") };
		};

		const chipsIn = (row: HTMLElement) =>
			Array.from(row.querySelectorAll(".sr-only")).map(
				(chip) => chip.textContent,
			);

		it("opens each model into its reasoning levels, chips on the levels only", () => {
			const { levels } = openOpus(OPUS);

			expect(levels.map((row) => row.getAttribute("aria-label"))).toEqual([
				"Claude Opus 5.5 (OpenSlop), Low reasoning",
				"Claude Opus 5.5 (OpenSlop), Medium reasoning",
				"Claude Opus 5.5 (OpenSlop), High reasoning",
			]);
			expect(chipsIn(providerRow("Claude Opus 5.5"))).toEqual([]);
			expect(levels.map(chipsIn)).toEqual([
				["Moderate", "Balanced"],
				["Expensive", "Slow"],
				["Expensive", "Slow"],
			]);
		});

		it("checks medium for a pick that names no level", () => {
			const { levels } = openOpus(OPUS);

			expect(levels.map((row) => row.getAttribute("aria-checked"))).toEqual([
				"false",
				"true",
				"false",
			]);
		});

		it("checks the level picked, and hands back the one chosen", () => {
			const { levels, onChange } = openOpus({ ...OPUS, reasoning: "low" });

			expect(levels[0]?.getAttribute("aria-checked")).toBe("true");
			act(() => levels[2]?.click());
			expect(onChange).toHaveBeenCalledWith({ ...OPUS, reasoning: "high" });
		});
	});
});
