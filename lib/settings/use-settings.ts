"use client";

import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { ProviderSchema, type Provider } from "@/lib/connectors/types";

const tabSchema = z.enum(["models", "mcp"]);

export type SettingsTab = z.infer<typeof tabSchema>;

const TAB_PARAM = "settings";
const PROVIDER_PARAM = "provider";

export type SettingsRoute = {
	tab: SettingsTab | null;
	provider: Provider | null;
	open: (tab: SettingsTab, provider?: Provider) => void;
	close: () => void;
};

export function settingsQuery(
	params: URLSearchParams,
	tab: SettingsTab,
	provider?: Provider,
): string {
	const next = new URLSearchParams(params);
	next.set(TAB_PARAM, tab);
	if (provider) next.set(PROVIDER_PARAM, provider);
	else next.delete(PROVIDER_PARAM);
	return next.toString();
}

// Not router.replace: Next syncs useSearchParams with replaceState and skips a server render
function replaceQuery(query: string): void {
	const url = new URL(window.location.href);
	url.search = query;
	window.history.replaceState(null, "", url);
}

const currentParams = () => new URLSearchParams(window.location.search);

export function openSettings(tab: SettingsTab, provider?: Provider): void {
	replaceQuery(settingsQuery(currentParams(), tab, provider));
}

function closeSettings(): void {
	const params = currentParams();
	params.delete(TAB_PARAM);
	params.delete(PROVIDER_PARAM);
	replaceQuery(params.toString());
}

const parse = <T>(schema: z.ZodType<T>, value: string | null): T | null =>
	schema.safeParse(value).data ?? null;

/**
 * Settings live in the URL, so every way in is the same way: a menu item and a
 * pasted link both just navigate.
 */
export function useSettings(): SettingsRoute {
	const params = useSearchParams();

	return {
		tab: parse(tabSchema, params.get(TAB_PARAM)),
		provider: parse(ProviderSchema, params.get(PROVIDER_PARAM)),
		open: openSettings,
		close: closeSettings,
	};
}
