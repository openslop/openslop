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
import type { AssetConnectorType } from "@/lib/connectors/types";
import {
	CONCURRENCY_RANGE,
	withDefaultLimits,
	type ChangedConcurrencyLimits,
} from "@/lib/generation/concurrency";
import { clamp } from "@/lib/utils";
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
	setConcurrencyLimits: (patch: ChangedConcurrencyLimits) => Promise<void>;
	/** From the limit the change before it left, so quick clicks add up. */
	stepConcurrencyLimit: (type: AssetConnectorType, by: number) => Promise<void>;
	resetConcurrencyLimits: () => Promise<void>;
	saveOnboarding: (onboarding: Onboarding) => Promise<void>;
};

export type AccountStore = StoreApi<AccountContext>;

/** The settings a change builds on, so changes are saved one at a time. */
type Settings = Pick<AccountData, "models" | "concurrencyLimits">;

/** The account's settings live on the user record, so they follow the login. */
async function persistMetadata(
	data: Partial<Settings> | { onboarding: Onboarding },
): Promise<void> {
	const { error } = await createClient().auth.updateUser({ data });
	if (error) throw new Error(`Failed to save your account: ${error.message}`);
}

export function createAccountStore(initial: AccountData): AccountStore {
	return createStore<AccountContext>()((set, get) => {
		// Serialized so a pick made mid-flight builds on the previous one, not a stale snapshot.
		const queue = new PQueue({ concurrency: 1 });
		const apply = <K extends keyof Settings>(
			key: K,
			makeNext: () => Settings[K],
		) =>
			queue.add(async () => {
				const next = { [key]: makeNext() } as Pick<Settings, K>;
				await persistMetadata(next);
				set(next);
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

			setModels: (patch) =>
				apply("models", () => ({ ...get().models, ...patch })),

			resetModels: () => apply("models", () => ({})),

			setConcurrencyLimits: (patch) =>
				apply("concurrencyLimits", () => ({
					...get().concurrencyLimits,
					...patch,
				})),

			stepConcurrencyLimit: (type, by) =>
				apply("concurrencyLimits", () => {
					const changed = get().concurrencyLimits;
					const { min, max } = CONCURRENCY_RANGE;
					const limit = withDefaultLimits(changed)[type] + by;
					return { ...changed, [type]: clamp(limit, min, max) };
				}),

			resetConcurrencyLimits: () => apply("concurrencyLimits", () => ({})),

			saveOnboarding: async (onboarding) => {
				await persistMetadata({ onboarding });
				set({ onboarding });
			},
		};
	});
}
