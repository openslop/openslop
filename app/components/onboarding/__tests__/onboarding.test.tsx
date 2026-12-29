// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	chooseModel,
	click,
	clickButton,
	openMenu,
	type,
} from "@/app/components/canvas/__tests__/_mount";
import { SUGGESTED_TOP_UPS_USD } from "@/lib/billing/top-up";
import { formatTypesFor } from "@/lib/onboarding/format-types";
import { defaultModel } from "@/lib/onboarding/model-choice";
import type { OnboardingMode } from "@/lib/onboarding/steps";
import { createProject } from "@/lib/project/api";
import { account, providerKey } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { Onboarding } from "../onboarding";

const server = vi.hoisted(() => ({
	account: {} as Record<string, unknown>,
	refusesModels: false,
}));
const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push }),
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
vi.mock("@/lib/project/api", () => ({
	createProject: vi.fn(async () => ({ id: "p1" })),
}));
vi.mock("@/lib/user/use-balance", () => ({ useBalance: () => 0 }));
vi.mock("@/app/components/user-profile", () => ({ default: () => null }));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	vi.useFakeTimers();
	server.account = {};
	server.refusesModels = false;
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
});

const start = (mode: OnboardingMode, user = account) =>
	act(() =>
		root.render(
			<AccountStoreProvider account={user}>
				<Onboarding mode={mode} />
			</AccountStoreProvider>,
		),
	);

const press = async (name: string) => {
	await clickButton(name);
	await act(() => vi.runOnlyPendingTimersAsync());
};

it("asks again when the chosen models could not be saved, then opens the one project it made", async () => {
	server.refusesModels = true;
	start("local");
	await press("Skip");
	await press("Skip");
	await press("Skip");
	await press("Skip");

	expect(createProject).toHaveBeenCalledOnce();
	expect(server.account).not.toHaveProperty("onboarding");
	expect(push).not.toHaveBeenCalled();

	server.refusesModels = false;
	await press("Skip");

	expect(server.account).toMatchObject({
		models: { text: expect.anything() },
		onboarding: { completedAt: expect.any(String) },
	});
	expect(push).toHaveBeenCalledExactlyOnceWith("/projects/p1");
	expect(createProject).toHaveBeenCalledOnce();
});

it("asks again when the project could not be made, then makes it", async () => {
	vi.mocked(createProject).mockRejectedValueOnce(new Error("Network down"));
	start("local");
	await press("Skip");
	await press("Skip");
	await press("Skip");
	await press("Skip");
	expect(push).not.toHaveBeenCalled();

	await press("Skip");

	expect(push).toHaveBeenCalledExactlyOnceWith("/projects/p1");
});

it("sets up only the media the picked formats need", async () => {
	const [{ id, label, example }] = formatTypesFor(["stickman-explainers"]);
	start("local");
	await press("Skip");
	await press(`${label}${example}`);
	await press("Continue");
	await press("Continue");
	await press("Skip");

	expect(server.account).toMatchObject({
		models: { image: expect.anything() },
		onboarding: { formatTypes: [id] },
	});
	expect(server.account.models).not.toHaveProperty("video");
});

it("suggests models that run on a key the user already has", async () => {
	start("local", { ...account, providerKeys: [providerKey("fal")] });
	await press("Skip");
	await press("Skip");
	await press("Skip");
	await press("Skip");

	expect(server.account).toMatchObject({
		models: { video: { provider: "fal" } },
	});
});

it("saves no model for media the user turns off", async () => {
	start("local");
	await press("Skip");
	await press("Skip");
	await click('[role="switch"][aria-label="Videos"]');
	await press("Continue");
	await press("Skip");

	expect(server.account).toMatchObject({
		models: { image: expect.anything() },
	});
	expect(server.account.models).not.toHaveProperty("video");
});

it("saves the model the user picked over the suggested one", async () => {
	start("local");
	await press("Skip");
	await press("Skip");
	await openMenu('button[aria-label^="Text model:"]');
	await chooseModel("Anthropic", "Claude Haiku 4.5");
	await press("Continue");
	await press("Skip");

	expect(server.account).toMatchObject({
		models: { text: { provider: "anthropic", model: "Claude Haiku 4.5" } },
	});
});

it("keeps the models it showed when a key connects along the way", async () => {
	vi.spyOn(globalThis, "fetch").mockResolvedValue(
		Response.json({
			validation: { ok: true },
			providerKeys: [providerKey("openai")],
		}),
	);
	start("local");
	await press("Skip");
	await press("Skip");
	await openMenu('button[aria-label^="Images model:"]');
	await chooseModel("OpenAI", "GPT Image 2.6 Flare");
	await press("Continue");
	const field = Array.from(document.querySelectorAll("label")).find(
		({ textContent }) => textContent === "OpenAI API key",
	)?.control as HTMLInputElement;
	await type(field, "sk-openai");
	await act(async () => field.form?.requestSubmit());
	expect(document.body.textContent).toContain("(1 of ");
	await press("Skip");

	expect(server.account).toMatchObject({
		models: { text: defaultModel("text", { active: [], connected: [] }) },
	});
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
	await click('[role="radio"][value="hosted"]');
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
