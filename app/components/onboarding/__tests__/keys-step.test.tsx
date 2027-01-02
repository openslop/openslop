import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { account, providerKey } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { KeysStep } from "../keys-step";

it("counts only the keys that work as connected", () => {
	const html = renderToStaticMarkup(
		<AccountStoreProvider
			account={{
				...account,
				providerKeys: [
					providerKey("anthropic"),
					{ ...providerKey("openai"), status: "invalid" },
				],
			}}
		>
			<KeysStep
				nav={{ index: 0, count: 1, onNext: () => {} }}
				providers={["anthropic", "openai"]}
				storage="Kept in the vault."
			/>
		</AccountStoreProvider>,
	);

	expect(html).toContain("1 of 2 connected");
});
