import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { KeyStatus } from "@/lib/connectors/provider-key";

const STATUS: Partial<Record<string, KeyStatus>> = {
	anthropic: "valid",
	openai: "invalid",
};
vi.mock("@/app/components/models/use-provider-keys", () => ({
	useProviderKeyLookup: () => (provider: string) => {
		const status = STATUS[provider];
		return status ? { status, last4: "1234", createdAt: "2026-01-01" } : null;
	},
}));
vi.mock("@/lib/user/use-account", () => ({ useAccount: () => vi.fn() }));

import { KeysStep } from "../keys-step";

it("counts only the keys that work as connected", () => {
	const html = renderToStaticMarkup(
		<KeysStep
			nav={{ index: 0, count: 1, onNext: () => {} }}
			providers={["anthropic", "openai"]}
			storage="Kept in the vault."
		/>,
	);

	expect(html).toContain("1 of 2 connected");
});
