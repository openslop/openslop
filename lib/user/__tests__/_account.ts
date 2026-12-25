import type { ProviderKeyRecord } from "@/lib/connectors/provider-key";
import { AccountSchema } from "../account";
import type { AccountData } from "../account-store";

/** A new user's account: no saved models, no provider keys. */
export const account: AccountData = {
	...AccountSchema.parse({
		id: "ada",
		email: "ada@example.com",
		user_metadata: {},
	}),
	providerKeys: [],
};

/** A working key the account holds for `provider`. */
export const providerKey = (
	provider: ProviderKeyRecord["provider"],
): ProviderKeyRecord => ({
	provider,
	last4: "abcd",
	status: "valid",
	verifiedAt: null,
	createdAt: "2026-01-01",
});
