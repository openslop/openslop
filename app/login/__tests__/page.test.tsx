// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { click, type } from "@/app/components/canvas/__tests__/_mount";
import LoginPage from "../page";

type Otp = { options: { shouldCreateUser?: boolean } };

const noAccount = vi.hoisted(() =>
	Object.assign(new Error("Signups not allowed for otp"), {
		code: "otp_disabled",
	}),
);
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			signInWithOtp: async ({ options }: Otp) => ({
				error: options.shouldCreateUser === false ? noAccount : null,
			}),
		},
	}),
}));

const render = async (search: Record<string, string>) =>
	renderToStaticMarkup(
		await LoginPage({ searchParams: Promise.resolve(search) }),
	);

describe("LoginPage", () => {
	it("tells the user when a sign-in failed", async () => {
		const html = await render({ error: "auth_callback_failed" });
		expect(html).toContain('role="alert"');
	});

	it("renders no alert on a plain visit", async () => {
		expect(await render({})).not.toContain('role="alert"');
	});

	it("turns away an email with no account instead of creating one", async () => {
		const container = document.body.appendChild(document.createElement("div"));
		const root = createRoot(container);
		const page = await LoginPage({ searchParams: Promise.resolve({}) });
		act(() => root.render(page));
		const email = container.querySelector("input");
		if (!email) throw new Error("no email field rendered");

		await type(email, "stranger@example.com");
		await click('button[type="submit"]');

		const alert = container.querySelector('[role="alert"]');
		expect(alert).not.toBeNull();
		expect(alert?.textContent).not.toContain(noAccount.message);
		act(() => root.unmount());
		container.remove();
	});
});
