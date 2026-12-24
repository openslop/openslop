// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { click, clickButton } from "@/app/components/canvas/__tests__/_mount";
import type { ProviderKeyRecord } from "@/lib/connectors/provider-key";

const key = vi.hoisted(() => ({ current: null as ProviderKeyRecord | null }));
const account = vi.hoisted(() => ({ removeKey: vi.fn(), testKey: vi.fn() }));
const form = vi.hoisted(() => ({
	current: null as { onSaved: () => void; onCancel: () => void } | null,
}));

vi.mock("@/lib/user/use-account", () => ({
	useAccount: (select: (state: typeof account) => unknown) => select(account),
}));
vi.mock("@/app/components/models/use-provider-keys", () => ({
	useProviderKeyLookup: () => () => key.current,
}));
vi.mock("@/app/components/settings/provider-key-form", () => ({
	ProviderKeyForm: (props: typeof form.current) => {
		form.current = props;
		return <div data-provider-key-form />;
	},
}));

import { ProviderCard } from "../provider-card";

const STORED: ProviderKeyRecord = {
	provider: "anthropic",
	last4: "1234",
	status: "valid",
	verifiedAt: null,
	createdAt: "2026-01-01",
};

const render = (onDismissed = () => {}) =>
	renderToStaticMarkup(
		<ProviderCard provider="anthropic" selected onDismissed={onDismissed} />,
	);

describe("ProviderCard", () => {
	beforeEach(() => {
		key.current = STORED;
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

	it("deletes the provider's key once the user confirms", async () => {
		account.removeKey.mockResolvedValue(undefined);
		const root = createRoot(
			document.body.appendChild(document.createElement("div")),
		);
		act(() => root.render(<ProviderCard provider="anthropic" />));

		await clickButton("Delete key");
		expect(account.removeKey).not.toHaveBeenCalled();
		await click('[role="alertdialog"] button:last-child');

		expect(account.removeKey).toHaveBeenCalledExactlyOnceWith("anthropic");
		act(() => root.unmount());
	});

	it("keeps the key form open once its key is deleted", () => {
		const container = document.createElement("div");
		const root = createRoot(container);
		const renderCard = () =>
			act(() => root.render(<ProviderCard provider="anthropic" />));
		renderCard();

		key.current = null;
		renderCard();

		expect(container.querySelector("[data-provider-key-form]")).not.toBeNull();
		expect(form.current?.onCancel).toBeUndefined();
		act(() => root.unmount());
	});
});
