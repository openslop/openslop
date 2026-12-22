import PQueue from "p-queue";
import { createStore, type StoreApi } from "zustand/vanilla";
import { apiJson } from "@/lib/clients/http";
import {
	ProviderKeyCheckSchema,
	ProviderKeysViewSchema,
	type ProviderKeyRecord,
	type ProviderKeysView,
	type ValidationResult,
} from "@/lib/connectors/provider-key";
import type { ConnectorModels } from "@/lib/connectors/models";
import type { BYOKProvider } from "@/lib/connectors/provider-catalog";
import type { Onboarding } from "@/lib/onboarding/onboarding";
import { createClient } from "@/lib/supabase/client";
import type { Account } from "./account";

export type AccountData = Account & {
	/** Read on the server beside the user, so the pickers never open on a guess. */
	providerKeys: ProviderKeyRecord[];
};

export type AccountContext = AccountData & {
	saveKey: (
		provider: BYOKProvider,
		apiKey: string,
	) => Promise<ValidationResult>;
	testKey: (provider: BYOKProvider) => Promise<ValidationResult>;
	removeKey: (provider: BYOKProvider) => Promise<void>;
	/** Several types at once, since one pick can cover more than one. */
	setModels: (patch: ConnectorModels) => Promise<void>;
	resetModels: () => Promise<void>;
	saveOnboarding: (onboarding: Onboarding) => Promise<void>;
};

export type AccountStore = StoreApi<AccountContext>;

/** The account's settings live on the user record, so they follow the login. */
async function persistMetadata(
	data: { models: ConnectorModels } | { onboarding: Onboarding },
): Promise<void> {
	const { error } = await createClient().auth.updateUser({ data });
	if (error) throw new Error(`Failed to save your account: ${error.message}`);
}

export function createAccountStore(initial: AccountData): AccountStore {
	return createStore<AccountContext>()((set, get) => {
		// Serialized so a pick made mid-flight builds on the previous one, not on
		// a shared stale snapshot.
		const queue = new PQueue({ concurrency: 1 });
		const applyModels = (makeNext: () => ConnectorModels) =>
			queue.add(async () => {
				const next = makeNext();
				await persistMetadata({ models: next });
				set({ models: next });
			});
		const applyView = <T extends ProviderKeysView>(view: T): T => {
			set({ providerKeys: view.providerKeys });
			return view;
		};

		return {
			...initial,

			saveKey: async (provider, apiKey) =>
				applyView(
					await apiJson("/api/providers", ProviderKeyCheckSchema, {
						method: "POST",
						body: { provider, apiKey },
					}),
				).validation,

			testKey: async (provider) =>
				applyView(
					await apiJson(`/api/providers/${provider}`, ProviderKeyCheckSchema, {
						method: "POST",
					}),
				).validation,

			removeKey: async (provider) => {
				applyView(
					await apiJson(`/api/providers/${provider}`, ProviderKeysViewSchema, {
						method: "DELETE",
					}),
				);
			},

			setModels: (patch) => applyModels(() => ({ ...get().models, ...patch })),

			resetModels: () => applyModels(() => ({})),

			saveOnboarding: async (onboarding) => {
				await persistMetadata({ onboarding });
				set({ onboarding });
			},
		};
	});
}
