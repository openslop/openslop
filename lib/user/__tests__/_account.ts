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
