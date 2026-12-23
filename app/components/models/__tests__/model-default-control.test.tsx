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

	act(() =>
		document.body
			.querySelector<HTMLElement>(`[aria-label="${model} (Cartesia)"]`)
			?.click(),
	);

	expect(onChange).toHaveBeenCalledExactlyOnceWith({
		voice: { provider, model },
		tts: { provider, model },
	});
	act(() => root.unmount());
});
