// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { listModels } from "@/lib/connectors/models";
import {
	chooseMenuItem,
	menuItems,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";
import { ModelDefaultControl } from "../model-default-control";

vi.mock("../use-provider-keys", () => ({
	useProviderKeyLookup: () => (provider: string) =>
		provider === "cartesia" ? { provider } : null,
}));
vi.mock("@/lib/settings/use-settings", () => ({
	useSettings: () => ({ open: vi.fn() }),
}));

it("sets the picked model for its type", async () => {
	const onChange = vi.fn();
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	act(() =>
		root.render(
			<TooltipProvider>
				<ModelDefaultControl
					type="speech"
					scope="account"
					chain={{}}
					label="Speech"
					onChange={onChange}
				/>
			</TooltipProvider>,
		),
	);
	const [{ provider, model }] = listModels("speech").filter(
		(entry) => entry.provider === "cartesia",
	);

	await openMenu("button");
	await chooseMenuItem("Cartesia");
	const row = menuItems().find((item) => item?.startsWith(model));
	await chooseMenuItem(row ?? model);

	expect(onChange).toHaveBeenCalledExactlyOnceWith({
		speech: { provider, model },
	});
	act(() => root.unmount());
});
