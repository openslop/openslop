// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { redirect } from "next/navigation";
import { expect, it, vi } from "vitest";
import ConsentPage from "../page";

vi.mock("next/navigation", () => ({ notFound: vi.fn(), redirect: vi.fn() }));

const answer = (verdict: string) => async () => ({
	data: { redirect_url: `https://claude.ai/callback?verdict=${verdict}` },
	error: null,
});
vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({
		auth: {
			getUser: async () => ({ data: { user: { email: "a@b.co" } } }),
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

	await act(async () =>
		Array.from(document.body.querySelectorAll("button"))
			.find((button) => button.textContent === "Deny")
			?.click(),
	);

	expect(redirect).toHaveBeenCalledExactlyOnceWith(
		"https://claude.ai/callback?verdict=denied",
	);
	act(() => root.unmount());
});
