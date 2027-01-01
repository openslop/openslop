// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { click, clickButton, type } from "../canvas/__tests__/_mount";
import AuthForm from "../auth-form";

type Otp = { email: string; options: { data?: Record<string, unknown> } };

const outbox = vi.hoisted(() => [] as unknown[]);
const server = vi.hoisted(() => ({ down: false }));
const signInWithOAuth = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			signInWithOtp: async ({ email, options }: Otp) => {
				outbox.push({ email, data: options.data });
				return { error: server.down ? new Error("Network down") : null };
			},
			signInWithOAuth,
		},
	}),
}));

let container: HTMLElement;
let root: Root;

beforeEach(() => {
	outbox.length = 0;
	server.down = false;
	container = document.body.appendChild(document.createElement("div"));
	root = createRoot(container);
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
});

afterEach(() => act(() => root.unmount()));

const requestLink = async (email: string) => {
	const field = container.querySelector("input");
	if (!field) throw new Error("no email field");
	await type(field, email);
	await click('button[type="submit"]');
};

it("emails a link to the typed address, and to the corrected one after a typo", async () => {
	await requestLink("ada@exmaple.com");
	expect(container.textContent).toContain("ada@exmaple.com");

	await clickButton("Edit my email address");
	await requestLink("ada@example.com");
	expect(container.textContent).toContain("ada@example.com");

	expect(outbox).toEqual([
		{ email: "ada@exmaple.com", data: { full_name: "Ada" } },
		{ email: "ada@example.com", data: { full_name: "Ada" } },
	]);
});

it("sends another link to the same address when asked", async () => {
	await requestLink("ada@example.com");

	await clickButton("Send another login link");

	expect(outbox).toEqual([
		{ email: "ada@example.com", data: { full_name: "Ada" } },
		{ email: "ada@example.com", data: { full_name: "Ada" } },
	]);
});

it("says why another link could not be sent", async () => {
	await requestLink("ada@example.com");
	server.down = true;

	await clickButton("Send another login link");

	expect(container.querySelector('[role="alert"]')?.textContent).toBe(
		"Network down",
	);
});

it("signs in with Google", async () => {
	signInWithOAuth.mockResolvedValue({ error: null });

	await clickButton("Continue with Google");

	expect(signInWithOAuth).toHaveBeenCalledExactlyOnceWith(
		expect.objectContaining({ provider: "google" }),
	);
});
