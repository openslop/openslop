// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { redirect } from "next/navigation";
import { expect, it, vi } from "vitest";
import { clickButton } from "@/app/components/canvas/__tests__/_mount";
import ConsentPage from "../page";

vi.mock("next/navigation", () => ({ notFound: vi.fn(), redirect: vi.fn() }));

const answer = (verdict: string) => async () => ({
	data: { redirect_url: `https://claude.ai/callback?verdict=${verdict}` },
	error: null,
});
const getUser = vi.fn(
	async (): Promise<unknown> => ({
		data: { user: { email: "a@b.co" } },
	}),
);
vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({
		auth: {
			getUser,
			oauth: {
				getAuthorizationDetails: async () => ({
					data: {
						client: { name: "Claude" },
						redirect_uri: "https://claude.ai/callback",
					},
					error: null,
				}),
				approveAuthorization: answer("allowed"),
				denyAuthorization: answer("denied"),
			},
		},
	}),
}));

it("turns the agent away when the user denies it", async () => {
	const page = await ConsentPage({
		searchParams: Promise.resolve({ authorization_id: "auth-1" }),
	});
	const root = createRoot(
		document.body.appendChild(document.createElement("div")),
	);
	act(() => root.render(page));

	await clickButton("Deny");

	expect(redirect).toHaveBeenCalledExactlyOnceWith(
		"https://claude.ai/callback?verdict=denied",
	);
	act(() => root.unmount());
});

it("lets the agent in when the user allows it", async () => {
	const page = await ConsentPage({
		searchParams: Promise.resolve({ authorization_id: "auth-1" }),
	});
	const root = createRoot(
		document.body.appendChild(document.createElement("div")),
	);
	act(() => root.render(page));

	await clickButton("Allow");

	expect(redirect).toHaveBeenCalledExactlyOnceWith(
		"https://claude.ai/callback?verdict=allowed",
	);
	act(() => root.unmount());
});

it("brings a signed-out user back to the request once they log in", async () => {
	getUser.mockResolvedValue({ data: { user: null } });
	vi.mocked(redirect).mockImplementation((url) => {
		throw new Error(`redirected to ${url}`);
	});

	await expect(
		ConsentPage({
			searchParams: Promise.resolve({ authorization_id: "auth-1" }),
		}),
	).rejects.toThrow(
		"redirected to /login?next=%2Foauth%2Fconsent%3Fauthorization_id%3Dauth-1",
	);
});
