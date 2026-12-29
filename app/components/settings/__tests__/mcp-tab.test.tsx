// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { click, clickButton } from "@/app/components/canvas/__tests__/_mount";
import { connectOptions } from "@/lib/agent/mcp/connect-options";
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

const refocus = () =>
	act(async () => {
		window.dispatchEvent(new Event("focus"));
	});

describe("McpTab connected agents", () => {
	it("takes away an agent's access when the user disconnects it", async () => {
		await clickButton("Disconnect");
		await refocus();

		expect(container.textContent).toContain("No agents connected yet");
	});

	it("keeps listing an agent whose access could not be taken away", async () => {
		auth.down = true;

		await clickButton("Disconnect");

		expect(container.textContent).toContain("Disconnect");
	});
});

describe("McpTab connect via MCP", () => {
	const url = `${window.location.origin}/api/mcp`;
	const option = (name: string) => {
		const found = connectOptions(url).find((each) => each.name === name);
		if (!found) throw new Error(`no ${name} option`);
		return found;
	};
	const shownPanel = () =>
		container.querySelector('[role="tabpanel"][data-state="active"]');
	const pickTab = (name: string) =>
		act(async () => {
			const tab = Array.from(
				container.querySelectorAll<HTMLElement>('[role="tab"]'),
			).find(({ textContent }) => textContent === name);
			if (!tab) throw new Error(`no ${name} tab`);
			tab.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
		});

	it("opens on Claude Code's command, built from this page's origin", () => {
		expect(shownPanel()?.textContent).toContain(option("Claude Code").copy);
	});

	it("shows another agent's command and link when its tab is picked", async () => {
		await pickTab("Cursor");

		const { copy, link } = option("Cursor");
		expect(shownPanel()?.textContent).toContain(copy);
		expect(shownPanel()?.querySelector("a")?.getAttribute("href")).toBe(
			link?.href,
		);
	});

	it("copies the shown command", async () => {
		const writeText = vi.fn(async () => {});
		Object.defineProperty(navigator, "clipboard", {
			value: { writeText },
			configurable: true,
		});
		await pickTab("Codex");

		await click(
			'[role="tabpanel"][data-state="active"] button[aria-label="Copy"]',
		);

		expect(writeText).toHaveBeenCalledWith(option("Codex").copy);
	});
});
