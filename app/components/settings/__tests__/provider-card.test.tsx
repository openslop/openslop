// @vitest-environment happy-dom

import { act, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { clickButton } from "@/app/components/canvas/__tests__/_mount";
import { SUGGESTED_TOP_UPS_USD } from "@/lib/billing/top-up";
import { apiJson } from "@/lib/clients/http";
import { account, providerKey } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";

const form = vi.hoisted(() => ({
	current: null as { onSaved: () => void; onCancel: () => void } | null,
}));

vi.mock("next/navigation", () => ({
	useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock("@/lib/user/use-balance", () => ({ useBalance: () => 0 }));
vi.mock("@/lib/clients/http", () => ({ apiJson: vi.fn() }));
vi.mock("@/app/components/settings/provider-key-form", () => ({
	ProviderKeyForm: (props: typeof form.current) => {
		form.current = props;
		return <div data-provider-key-form />;
	},
}));

import { HostedProviderCard, KEY_STATUS, ProviderCard } from "../provider-card";

const storedKeyCard = (
	props?: Omit<ComponentProps<typeof ProviderCard>, "provider">,
) => (
	<AccountStoreProvider
		account={{ ...account, providerKeys: [providerKey("anthropic")] }}
	>
		<ProviderCard provider="anthropic" {...props} />
	</AccountStoreProvider>
);

const render = (onDismissed = () => {}) =>
	renderToStaticMarkup(storedKeyCard({ selected: true, onDismissed }));

describe("ProviderCard", () => {
	beforeEach(() => {
		form.current = null;
	});

	it("opens the key form when a link lands on the row", () => {
		expect(render()).toContain("data-provider-key-form");
	});

	it.each(["onSaved", "onCancel"] as const)(
		"%s on a stored key spends the link so a remount cannot reopen the form",
		(finish) => {
			const onDismissed = vi.fn();
			render(onDismissed);
			form.current?.[finish]();
			expect(onDismissed).toHaveBeenCalledTimes(1);
		},
	);

	it("says a stored key stopped working once the user tests it", async () => {
		vi.mocked(apiJson).mockResolvedValue({
			providerKeys: [{ ...providerKey("anthropic"), status: "invalid" }],
		});
		const container = document.body.appendChild(document.createElement("div"));
		const root = createRoot(container);
		act(() => root.render(storedKeyCard()));
		expect(container.textContent).toContain(KEY_STATUS.valid.label);

		await clickButton("Test");

		expect(container.textContent).toContain(KEY_STATUS.invalid.label);
		act(() => root.unmount());
	});

	it("asks for a new key when the user replaces the stored one", async () => {
		const root = createRoot(
			document.body.appendChild(document.createElement("div")),
		);
		act(() => root.render(storedKeyCard()));
		expect(document.querySelector("[data-provider-key-form]")).toBeNull();

		await clickButton("Replace key");

		expect(document.querySelector("[data-provider-key-form]")).not.toBeNull();
		act(() => root.unmount());
	});

	it("deletes the provider's key once the user confirms, then asks for a new one", async () => {
		vi.mocked(apiJson).mockResolvedValue({ providerKeys: [] });
		const root = createRoot(
			document.body.appendChild(document.createElement("div")),
		);
		act(() => root.render(storedKeyCard()));

		await clickButton("Delete key");
		expect(apiJson).not.toHaveBeenCalled();
		await clickButton("Delete key", '[role="alertdialog"]');

		expect(apiJson).toHaveBeenCalledExactlyOnceWith(
			"/api/providers/anthropic",
			expect.anything(),
			{ method: "DELETE" },
		);
		expect(document.querySelector("[data-provider-key-form]")).not.toBeNull();
		expect(form.current?.onCancel).toBeUndefined();
		act(() => root.unmount());
	});
});

describe("HostedProviderCard", () => {
	it("tops up the balance from Add funds and brings the user back to their settings", async () => {
		vi.mocked(apiJson).mockResolvedValue({
			url: "https://checkout.stripe.com/c/pay/cs_1",
		});
		vi.spyOn(window.location, "assign").mockImplementation(() => {});
		const [usd] = SUGGESTED_TOP_UPS_USD;
		const root = createRoot(
			document.body.appendChild(document.createElement("div")),
		);
		act(() => root.render(<HostedProviderCard />));

		await clickButton("Add funds");
		act(() => root.render(<HostedProviderCard />));
		await clickButton(`$${usd}`);
		await clickButton(`Top up $${usd}`);

		expect(apiJson).toHaveBeenCalledExactlyOnceWith(
			"/api/billing/checkout",
			expect.anything(),
			{
				method: "POST",
				body: { amountUsd: usd, returnPath: "/?settings=models" },
			},
		);
		act(() => root.unmount());
	});
});
