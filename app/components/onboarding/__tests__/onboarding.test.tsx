// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SUGGESTED_TOP_UPS_USD } from "@/lib/billing/top-up";
import type { OnboardingMode } from "@/lib/onboarding/steps";
import { createProject } from "@/lib/project/api";
import { AccountSchema } from "@/lib/user/account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { Onboarding } from "../onboarding";

const server = vi.hoisted(() => ({
	account: {} as Record<string, unknown>,
	refusesModels: false,
}));
const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push }),
	usePathname: () => "/onboarding",
	useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			updateUser: async ({ data }: { data: Record<string, unknown> }) => {
				if (server.refusesModels && "models" in data)
					return { error: new Error("Network down") };
				Object.assign(server.account, data);
				return { error: null };
			},
		},
	}),
}));
vi.mock("@/lib/project/api", () => ({ createProject: vi.fn() }));
vi.mock("@/lib/user/use-balance", () => ({ useBalance: () => 0 }));
vi.mock("@/app/components/user-profile", () => ({ default: () => null }));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	vi.useFakeTimers();
	server.account = {};
	server.refusesModels = false;
	vi.mocked(createProject).mockResolvedValue({
		id: "p1",
		name: "Untitled",
		thumbnail_url: null,
		updated_at: "2026-12-23T00:00:00.000Z",
	});
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
	vi.useRealTimers();
});

const start = (mode: OnboardingMode) =>
	act(() =>
		root.render(
			<AccountStoreProvider
				account={{
					...AccountSchema.parse({
						id: "ada",
						email: "ada@example.com",
						user_metadata: {},
					}),
					providerKeys: [],
				}}
			>
				<Onboarding mode={mode} />
			</AccountStoreProvider>,
		),
	);

const press = (name: string) =>
	act(async () => {
		const button = Array.from(container.querySelectorAll("button")).find(
			({ textContent }) => textContent === name,
		);
		if (!button) throw new Error(`no ${name} button`);
		button.click();
		await vi.runOnlyPendingTimersAsync();
	});

it("asks again when the chosen models could not be saved, then opens the one project it made", async () => {
	server.refusesModels = true;
	start("local");
	await press("Skip");
	await press("Skip");
	await press("Skip");
	await press("Skip");

	expect(server.account).not.toHaveProperty("onboarding");
	expect(push).not.toHaveBeenCalled();

	server.refusesModels = false;
	await press("Skip");

	expect(server.account).toMatchObject({
		models: { llm: expect.anything() },
		onboarding: { completedAt: expect.any(String) },
	});
	expect(push).toHaveBeenCalledExactlyOnceWith("/projects/p1");
	expect(createProject).toHaveBeenCalledOnce();
});

it("finishes setting up before checkout, which comes back to the new project", async () => {
	const [usd] = SUGGESTED_TOP_UPS_USD;
	const fetch = vi
		.spyOn(globalThis, "fetch")
		.mockResolvedValue(Response.json({ url: "https://checkout.stripe.com/1" }));
	vi.spyOn(window.location, "assign").mockImplementation(() => {});
	start("hosted");
	await press("Skip");
	await press("Skip");
	await press("Skip");
	await act(async () =>
		container
			.querySelector<HTMLButtonElement>('[role="radio"][value="hosted"]')
			?.click(),
	);
	await press("Continue");
	await press(`$${usd}`);
	await press(`Top up $${usd}`);

	const [, checkout] = fetch.mock.lastCall ?? [];
	expect(JSON.parse(String(checkout?.body))).toMatchObject({
		amountUsd: usd,
		returnPath: "/projects/p1",
	});
	expect(server.account).toEqual({
		onboarding: expect.objectContaining({ completedAt: expect.any(String) }),
	});
});
