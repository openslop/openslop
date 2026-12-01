"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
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

/** For code outside React. Next keeps useSearchParams in sync with history.replaceState. */
export function openSettings(tab: SettingsTab, provider?: Provider): void {
	const params = new URLSearchParams(window.location.search);
	window.history.replaceState(
		null,
		"",
		`?${settingsQuery(params, tab, provider)}`,
	);
}

const parse = <T>(schema: z.ZodType<T>, value: string | null): T | null =>
	schema.safeParse(value).data ?? null;

/**
 * Settings live in the URL, so every way in is the same way: a menu item and a
 * pasted link both just navigate.
 */
export function useSettings(): SettingsRoute {
	const router = useRouter();
	const pathname = usePathname();
	const params = useSearchParams();

	const navigate = (query: string) =>
		router.replace(query ? `${pathname}?${query}` : pathname, {
			scroll: false,
		});

	return {
		tab: parse(tabSchema, params.get(TAB_PARAM)),
		provider: parse(ProviderSchema, params.get(PROVIDER_PARAM)),
		open: (tab, provider) => navigate(settingsQuery(params, tab, provider)),
		close: () => {
			const next = new URLSearchParams(params);
			next.delete(TAB_PARAM);
			next.delete(PROVIDER_PARAM);
			navigate(next.toString());
		},
	};
}
