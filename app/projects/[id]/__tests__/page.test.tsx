import { expect, it, vi } from "vitest";
import ProjectPage from "../page";

const server = vi.hoisted(() => ({ user: null as { id: string } | null }));

vi.mock("next/navigation", () => ({
	notFound: () => {
		throw new Error("not found");
	},
	redirect: (path: string) => {
		throw new Error(`redirected to ${path}`);
	},
}));
vi.mock("../project-editor", () => ({ default: () => null }));
vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({
		auth: { getUser: async () => ({ data: { user: server.user } }) },
		from: () => ({
			select: () => ({
				eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }),
			}),
		}),
	}),
}));

const open = () =>
	ProjectPage({
		params: Promise.resolve({ id: "00000000-0000-4000-8000-000000000000" }),
	});

it("sends a signed-out visitor home to sign in", async () => {
	server.user = null;

	await expect(open()).rejects.toThrow("redirected to /");
});

it("shows the not-found page for a project the user cannot see", async () => {
	server.user = { id: "u1" };

	await expect(open()).rejects.toThrow("not found");
});
