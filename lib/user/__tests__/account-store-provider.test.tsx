// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import type { AccountData } from "../account-store";
import { AccountStoreProvider } from "../account-store-provider";
import { useAccount } from "../use-account";
import { account } from "./_account";

function TextModel() {
	return useAccount((state) => state.models.text?.model);
}

it("follows the account a page refresh brings", () => {
	const container = document.createElement("div");
	const root = createRoot(container);
	const render = (account: AccountData) =>
		act(() =>
			root.render(
				<AccountStoreProvider account={account}>
					<TextModel />
				</AccountStoreProvider>,
			),
		);

	render(account);
	render({
		...account,
		models: { text: { provider: "anthropic", model: "claude-opus" } },
	});

	expect(container.textContent).toBe("claude-opus");
	act(() => root.unmount());
});
