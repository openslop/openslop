// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	chooseModel,
	clickButton,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ModelRef } from "@/lib/connectors/types";
import { account, providerKey } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { ModelsTab } from "../models-tab";

const saved = vi.hoisted(() => ({ models: {} as Record<string, unknown> }));

vi.mock("next/navigation", () => ({
	useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			updateUser: async ({ data }: { data: typeof saved }) => {
				saved.models = data.models;
				return { error: null };
			},
		},
	}),
}));

const IMAGE: ModelRef = { provider: "openslop", model: "Seedream 5 Lite" };
const OPUS: ModelRef = { provider: "anthropic", model: "Claude Opus 5.5" };
const HAIKU: ModelRef = { provider: "anthropic", model: "Claude Haiku 4.5" };

let root: Root;

beforeEach(() => {
	saved.models = { image: IMAGE, text: OPUS };
	root = createRoot(document.body.appendChild(document.createElement("div")));
	act(() =>
		root.render(
			<AccountStoreProvider
				account={{
					...account,
					models: { image: IMAGE, text: OPUS },
					providerKeys: [providerKey("anthropic")],
				}}
			>
				<TooltipProvider>
					<ModelsTab onAddProviders={() => {}} />
				</TooltipProvider>
			</AccountStoreProvider>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

it("saves a picked account default and leaves the other defaults alone", async () => {
	await openMenu('button[aria-label^="Text model:"]');
	await chooseModel("Anthropic", "Claude Haiku 4.5");

	expect(saved.models).toEqual({ image: IMAGE, text: HAIKU });
});

it("clears the account's own picks on Reset to recommended", async () => {
	await clickButton("Reset to recommended");

	expect(saved.models).toEqual({});
});
