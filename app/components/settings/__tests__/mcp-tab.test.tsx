// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { McpTab } from "../mcp-tab";

const auth = vi.hoisted(() => ({
	grants: [] as { client: { id: string; name: string } }[],
	down: false,
}));

vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: {
			oauth: {
				listGrants: async () => ({ data: auth.grants, error: null }),
				revokeGrant: async ({ clientId }: { clientId: string }) => {
					if (auth.down) return { error: new Error("Network down") };
					auth.grants = auth.grants.filter(
						(grant) => grant.client.id !== clientId,
					);
					return { error: null };
				},
			},
		},
	}),
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(async () => {
	auth.grants = [{ client: { id: "client-1", name: "Claude Code" } }];
	auth.down = false;
	root = createRoot(container);
	await act(async () =>
		root.render(
			<TooltipProvider>
				<McpTab />
			</TooltipProvider>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

const disconnect = () =>
	act(async () =>
		Array.from(container.querySelectorAll("button"))
			.find((button) => button.textContent === "Disconnect")
			?.click(),
	);

const refocus = () =>
	act(async () => {
		window.dispatchEvent(new Event("focus"));
	});

describe("McpTab connected agents", () => {
	it("takes away an agent's access when the user disconnects it", async () => {
		await disconnect();
		await refocus();

		expect(container.textContent).not.toContain("Claude Code");
	});

	it("keeps listing an agent whose access could not be taken away", async () => {
		auth.down = true;

		await disconnect();

		expect(container.textContent).toContain("Claude Code");
	});
});
