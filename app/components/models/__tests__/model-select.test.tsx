// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ModelRef, Provider } from "@/lib/connectors/types";

const keyed = new Set<Provider>();
const openSettings = vi.fn();
let onlyProvider: Provider | null = null;

vi.mock("../use-provider-keys", () => {
	const keyFor = (provider: Provider) =>
		keyed.has(provider) ? { provider } : null;
	return { useProviderKeyLookup: () => keyFor, useProviderKey: keyFor };
});

vi.mock("@/lib/settings/use-settings", () => ({
	useSettings: () => ({ open: openSettings }),
}));

vi.mock("@/lib/connectors/models", async (importOriginal) => {
	const actual =
		await importOriginal<typeof import("@/lib/connectors/models")>();
	return {
		...actual,
		listModels: (type: Parameters<typeof actual.listModels>[0]) =>
			actual
				.listModels(type)
				.filter((entry) => !onlyProvider || entry.provider === onlyProvider),
	};
});

import { ConnectHint, ModelSelect } from "../model-select";

let root: Root | undefined;

afterEach(() => {
	act(() => root?.unmount());
	document.body.innerHTML = "";
	keyed.clear();
	onlyProvider = null;
});

/** Opens a speech-to-text picker, served today by OpenSlop, Cartesia and ElevenLabs. */
function openPicker(value: ModelRef) {
	const onChange = vi.fn();
	const container = document.body.appendChild(document.createElement("div"));
	root = createRoot(container);
	act(() =>
		root?.render(
			<TooltipProvider>
				<ModelSelect type="stt" value={value} onChange={onChange}>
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
	Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));

const providerRow = (name: string) => {
	const row = menuRows().find(
		(item) =>
			item.hasAttribute("aria-haspopup") && item.textContent?.startsWith(name),
	);
	if (!row) throw new Error(`no provider row ${name}`);
	return row;
};

/** Opens a provider's submenu the way the keyboard does, and returns its rows. */
function openProvider(name: string) {
	const row = providerRow(name);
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
		openPicker({ provider: "elevenlabs", model: "Scribe v3" });

		expect(isChecked(providerRow("ElevenLabs"))).toBe(true);
		expect(isChecked(providerRow("OpenSlop"))).toBe(false);
	});

	it("opens a provider into its models, each read out with its provider", () => {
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

	it("flags a provider without a key once, and sends its models to settings", () => {
		keyed.add("openslop");
		const onChange = openPicker({ provider: "openslop", model: "Scribe v3" });

		expect(providerRow("ElevenLabs").textContent).toContain("Connect");
		expect(
			providerRow("ElevenLabs").querySelector(".sr-only")?.textContent,
		).toBe("Add your ElevenLabs API key to generate with this model");
		expect(providerRow("OpenSlop").querySelector(".sr-only")).toBeNull();

		const rows = openProvider("ElevenLabs");
		expect(rows.some((row) => row.textContent?.includes("API key"))).toBe(
			false,
		);

		act(() => rows[0]?.click());
		expect(onChange).not.toHaveBeenCalled();
		expect(openSettings).toHaveBeenCalledWith("models", "elevenlabs");
	});

	it("lists the models directly when one provider serves the type", () => {
		onlyProvider = "openslop";
		keyed.add("openslop");
		openPicker({ provider: "openslop", model: "Scribe v3" });

		const rows = menuRows();
		expect(rows.some((row) => row.hasAttribute("aria-haspopup"))).toBe(false);
		expect(rows.map((row) => row.getAttribute("aria-label"))).toEqual([
			"Scribe v3 (OpenSlop)",
		]);
		expect(rows.map(isChecked)).toEqual([true]);
	});
});

describe("ConnectHint", () => {
	it("shows Connect, reads out the API-key label, and nests no button in the menu row", () => {
		const html = renderToStaticMarkup(
			<TooltipProvider>
				<ConnectHint provider="anthropic" />
			</TooltipProvider>,
		);
		expect(html).toContain(">Connect</span>");
		expect(html).toContain(
			"Add your Anthropic API key to generate with this model",
		);
		expect(html).not.toContain("<button");
	});
});
