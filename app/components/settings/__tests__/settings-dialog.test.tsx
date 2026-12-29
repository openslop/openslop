// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { clickButton, type } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import { openSettings } from "@/lib/settings/use-settings";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { SettingsDialog } from "../settings-dialog";

vi.mock("next/navigation", () => ({
	useSearchParams: () => new URLSearchParams(window.location.search),
}));

it("asks for the key of the provider the user picks to connect", async () => {
	openSettings("models");
	const root = createRoot(
		document.body.appendChild(document.createElement("div")),
	);
	act(() =>
		root.render(
			<AccountStoreProvider account={account}>
				<TooltipProvider>
					<SettingsDialog />
				</TooltipProvider>
			</AccountStoreProvider>,
		),
	);

	await clickButton("Add providers");
	const search = document.querySelector<HTMLInputElement>(
		'input[aria-label="Search providers and models"]',
	);
	if (!search) throw new Error("no provider search");
	await type(search, "Cartesia");
	await clickButton("Connect");

	expect(document.querySelector("form label")?.textContent).toBe(
		"Cartesia API key",
	);
	act(() => root.unmount());
});
