// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { click, type } from "@/app/components/canvas/__tests__/_mount";
import SignupPage from "../page";

type Otp = {
	email: string;
	options: { shouldCreateUser?: boolean; data?: object };
};

const accounts = vi.hoisted(() => [] as object[]);
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			signInWithOtp: async ({ email, options }: Otp) => {
				if (options.shouldCreateUser === false)
					return { error: new Error("Signups not allowed for otp") };
				accounts.push({ email, ...options.data });
				return { error: null };
			},
		},
	}),
}));

it("creates an account under the name and email a new user typed", async () => {
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	act(() => root.render(<SignupPage />));
	const name = container.querySelector<HTMLInputElement>(
		'input[name="fullName"]',
	);
	const email = container.querySelector<HTMLInputElement>(
		'input[name="email"]',
	);
	if (!name || !email) throw new Error("no signup fields rendered");

	await type(name, "Ada Lovelace");
	await type(email, "ada@example.com");
	await click('button[type="submit"]');

	expect(accounts).toEqual([
		{ email: "ada@example.com", full_name: "Ada Lovelace" },
	]);
	act(() => root.unmount());
});
