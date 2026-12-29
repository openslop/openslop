// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { signOut } from "@/lib/auth/session";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { chooseMenuItem, openMenu } from "../canvas/__tests__/_mount";
import UserProfile from "../user-profile";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/lib/auth/session", () => ({ signOut: vi.fn() }));
vi.mock("../settings/settings-dialog", () => ({ SettingsDialog: () => null }));

let root: Root;
beforeEach(() => {
	root = createRoot(document.body.appendChild(document.createElement("div")));
	act(() =>
		root.render(
			<AccountStoreProvider account={account}>
				<UserProfile />
			</AccountStoreProvider>,
		),
	);
});
afterEach(() => act(() => root.unmount()));

it("opens the settings from the account menu", async () => {
	await openMenu('button[aria-label="Account menu"]');
	await chooseMenuItem("Settings");

	expect(window.location.search).toBe("?settings=models");
});

it("signs the user out, then reloads the page as signed out", async () => {
	const signingOut = Promise.withResolvers<void>();
	vi.mocked(signOut).mockReturnValue(signingOut.promise);

	await openMenu('button[aria-label="Account menu"]');
	await chooseMenuItem("Log out");
	expect(signOut).toHaveBeenCalledOnce();
	expect(refresh).not.toHaveBeenCalled();

	await act(async () => signingOut.resolve());
	expect(refresh).toHaveBeenCalledOnce();
});
