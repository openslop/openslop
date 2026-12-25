// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { click, clickButton, type } from "../canvas/__tests__/_mount";
import AuthForm from "../auth-form";

type Otp = { email: string; options: { data?: Record<string, unknown> } };

const outbox = vi.hoisted(() => [] as unknown[]);
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			signInWithOtp: async ({ email, options }: Otp) => {
				outbox.push({ email, data: options.data });
				return { error: null };
			},
		},
	}),
}));

it("emails a link to the typed address, and to the corrected one after a typo", async () => {
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	act(() =>
		root.render(
			<AuthForm
				heading="Sign up"
				subtitle="Create your account"
				submitLabel="Send signup link"
				otpData={{ full_name: "Ada" }}
			/>,
		),
	);
	const requestLink = async (email: string) => {
		const field = container.querySelector("input");
		if (!field) throw new Error("no email field");
		await type(field, email);
		await click('button[type="submit"]');
	};

	await requestLink("ada@exmaple.com");
	expect(container.textContent).toContain("ada@exmaple.com");

	await clickButton("Edit my email address");
	await requestLink("ada@example.com");
	expect(container.textContent).toContain("ada@example.com");

	expect(outbox).toEqual([
		{ email: "ada@exmaple.com", data: { full_name: "Ada" } },
		{ email: "ada@example.com", data: { full_name: "Ada" } },
	]);
	act(() => root.unmount());
});
