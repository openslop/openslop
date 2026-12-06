// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
	MountedDialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { SettingsDialog } from "../settings-dialog";
import { SettingsRow, SettingsSection } from "../settings-section";

vi.mock("@/lib/settings/use-settings", () => ({
	useSettings: () => ({
		tab: "models" as const,
		provider: null,
		open: vi.fn(),
		close: vi.fn(),
	}),
}));

vi.mock("../models-tab", () => ({
	ModelsTab: () => <div data-models-tab />,
}));

vi.mock("../mcp-tab", () => ({
	McpTab: () => <div data-mcp-tab />,
}));

vi.mock("../add-providers-view", () => ({
	AddProvidersView: () => <div data-add-providers />,
}));

let root: Root | undefined;

afterEach(() => {
	if (root) {
		act(() => root?.unmount());
		root = undefined;
	}
	document.body.innerHTML = "";
});

describe("responsive dialog and settings layout", () => {
	it("exposes the @container/dialog named container on DialogContent", () => {
		const host = document.body.appendChild(document.createElement("div"));
		root = createRoot(host);
		act(() =>
			root?.render(
				<MountedDialog open onOpenChange={() => {}}>
					<DialogContent>
						<DialogTitle>Test</DialogTitle>
						<DialogDescription className="sr-only">Test</DialogDescription>
						<div data-body-probe />
					</DialogContent>
				</MountedDialog>,
			),
		);

		const probe = document.querySelector("[data-body-probe]");
		expect(probe?.parentElement?.className).toContain("@container/dialog");
	});

	it("stacks the settings nav horizontally below @2xl/dialog", () => {
		const host = document.body.appendChild(document.createElement("div"));
		root = createRoot(host);
		act(() => root?.render(<SettingsDialog />));

		const nav = document.querySelector('nav[aria-label="Settings"]');
		expect(nav?.className).toContain("@max-2xl/dialog:w-full");
		expect(nav?.className).toContain("@max-2xl/dialog:flex-row");
		expect(nav?.parentElement?.className).toContain("@max-2xl/dialog:flex-col");
	});

	it("allows SettingsSection headers and SettingsRow controls to wrap", () => {
		const host = document.body.appendChild(document.createElement("div"));
		root = createRoot(host);
		act(() =>
			root?.render(
				<SettingsSection
					title="Providers"
					action={<button type="button">Add</button>}
				>
					<SettingsRow label={<span>Default model</span>}>
						<button type="button">Pick</button>
					</SettingsRow>
				</SettingsSection>,
			),
		);

		const headingRow = host.querySelector("section > div");
		const row = host.querySelector("section > div + div");
		expect(headingRow?.className).toContain("flex-wrap");
		expect(row?.className).toContain("flex-wrap");
		expect(row?.lastElementChild?.className).toContain("flex-wrap");
		expect(row?.lastElementChild?.className).not.toContain("shrink-0");
	});
});
