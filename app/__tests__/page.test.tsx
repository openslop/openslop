// @vitest-environment happy-dom

import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import Home from "../page";

const server = vi.hoisted(() => ({ user: null as unknown }));

vi.mock("next/navigation", () => ({
	useRouter: () => ({}),
	usePathname: () => "/",
	useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/api/provider-keys", () => ({
	listProviderKeys: async () => [],
}));
vi.mock("@/app/components/user-profile", () => ({ default: () => null }));
vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({
		auth: { getUser: async () => ({ data: { user: server.user } }) },
		from: () => ({
			select: () => ({
				order: async () => ({
					data: [
						{
							id: "p1",
							name: "Cat surfs",
							thumbnail_url: null,
							updated_at: "2026-10-16T00:00:00.000Z",
						},
					],
					error: null,
				}),
			}),
		}),
	}),
}));

const user = (onboarding: { completedAt?: string }) => ({
	id: "u1",
	email: "ada@example.com",
	user_metadata: { onboarding },
});

it("shows a user who is set up their projects", async () => {
	server.user = user({ completedAt: "2026-10-01T00:00:00.000Z" });

	expect(renderToStaticMarkup(await Home())).toContain("Cat surfs");
});

it("sets a new user up before showing any projects", async () => {
	server.user = user({});

	const html = renderToStaticMarkup(await Home());

	expect(html).toContain("Step 1 of");
	expect(html).not.toContain("Cat surfs");
});
