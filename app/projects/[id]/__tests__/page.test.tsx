// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { clickButton } from "@/app/components/canvas/__tests__/_mount";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import ProjectPage from "../page";

const PROJECT_ID = "00000000-0000-4000-8000-000000000000";
const FOX = "https://cdn.example/fox.png";

const SAVED = {
	script: '<image id="shot-1">a fox at dawn</image>',
	store: { title: "Fox and friends" },
	updated_at: "2026-12-01T00:00:00+00:00",
	generation: {
		"shot-1": {
			state: "ready",
			pinned: true,
			inputs: inputsFor("a fox at dawn"),
			result: { imageUrl: FOX, durationSec: 0 },
		},
	},
};

const server = vi.hoisted(() => ({
	user: null as object | null,
	project: null as object | null,
	messages: [] as object[],
}));

vi.mock("next/navigation", () => ({
	notFound: () => {
		throw new Error("not found");
	},
	redirect: (path: string) => {
		throw new Error(`redirected to ${path}`);
	},
	useRouter: () => ({ refresh() {} }),
	useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/api/provider-keys", () => ({
	listProviderKeys: async () => [],
}));
vi.mock("@/lib/api/jobs", () => ({
	loadElementJobs: async () => [],
}));
vi.mock("@/lib/api/conversations", () => ({
	loadTranscript: async () => server.messages,
}));
vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({
		auth: { getUser: async () => ({ data: { user: server.user } }) },
		from: () => ({
			select: () => ({
				eq: () => ({
					maybeSingle: async () => ({ data: server.project, error: null }),
				}),
			}),
		}),
	}),
}));
vi.mock("@/lib/supabase/use-live-read", () => ({
	useLiveRead: () => undefined,
}));
vi.mock("@/app/components/sloppy/agent-bridge", () => ({
	AgentBridge: () => null,
}));
vi.mock("@/lib/project/element-history", () => ({
	elementHistoryStorage: () => ({ read: async () => [] }),
}));

const open = () => ProjectPage({ params: Promise.resolve({ id: PROJECT_ID }) });

it("sends a signed-out visitor home to sign in", async () => {
	server.user = null;

	await expect(open()).rejects.toThrow("redirected to /");
});

it("shows the not-found page for a project the user cannot see", async () => {
	server.user = { id: "u1" };

	await expect(open()).rejects.toThrow("not found");
});

it("opens a project with the title, script, results and chat it was saved with", async () => {
	server.user = { id: "u1", email: "ada@example.com", user_metadata: {} };
	server.project = SAVED;
	server.messages = [
		{ id: "m1", role: "user", parts: [{ type: "text", text: "add an owl" }] },
	];
	const page = document.body.appendChild(document.createElement("div"));
	const root = createRoot(page);
	const project = await open();
	await act(async () => root.render(project));

	const title = page.querySelector<HTMLInputElement>(
		'[aria-label="Project title"]',
	);
	expect(title?.value).toBe("Fox and friends");
	expect(page.textContent).toContain("a fox at dawn");
	expect(page.querySelector(`img[src*="${FOX}"]`)).not.toBeNull();
	await clickButton("Sloppy");
	expect(page.textContent).toContain("add an owl");

	act(() => root.unmount());
});
