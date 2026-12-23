// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { listModels } from "@/lib/connectors/models";
import { ModelDefaultControl } from "../model-default-control";

vi.mock("../use-provider-keys", () => ({
	useProviderKeyLookup: () => (provider: string) =>
		provider === "cartesia" ? { provider } : null,
}));
vi.mock("@/lib/settings/use-settings", () => ({
	useSettings: () => ({ open: vi.fn() }),
}));

const menuRows = (menu: ParentNode = document.body) =>
	Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'));

function openProvider(name: string) {
	const row = menuRows().find(
		(item) =>
			item.hasAttribute("aria-haspopup") && item.textContent?.startsWith(name),
	);
	if (!row) throw new Error(`no provider row ${name}`);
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

it("gives every type in the group the model picked for it", () => {
	const onChange = vi.fn();
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	act(() =>
		root.render(
			<TooltipProvider>
				<ModelDefaultControl
					types={["voice", "tts"]}
					scope="account"
					chain={{}}
					label="Speech"
					onChange={onChange}
				/>
			</TooltipProvider>,
		),
	);
	act(() => {
		container
			.querySelector("button")
			?.dispatchEvent(
				new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
			);
	});
	const [{ provider, model }] = listModels("voice").filter(
		(entry) => entry.provider === "cartesia",
	);

	const row = openProvider("Cartesia").find(
		(item) => item.getAttribute("aria-label") === `${model} (Cartesia)`,
	);
	if (!row) throw new Error(`no model row ${model} (Cartesia)`);
	act(() => row.click());

	expect(onChange).toHaveBeenCalledExactlyOnceWith({
		voice: { provider, model },
		tts: { provider, model },
	});
	act(() => root.unmount());
});
