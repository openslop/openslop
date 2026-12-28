// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Toaster } from "sonner";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { ActiveCaptionFont } from "../caption-fonts";

vi.mock("@/lib/captions/load-caption-font", () => ({
	loadCaptionFont: async (font: string) => {
		if (font === "Bangers") throw new Error("404 Not Found");
	},
}));

const page = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(page);
});
afterEach(() => act(() => root.unmount()));

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)));

it("tells the user when the font the project captions with fails to load", async () => {
	const store = createProjectStore();
	act(() =>
		root.render(
			<ProjectStoreProvider store={store}>
				<ActiveCaptionFont />
				<Toaster />
			</ProjectStoreProvider>,
		),
	);
	await settle();
	expect(page.textContent).toBe("");

	act(() =>
		store.getState().updateVideoSettings({ captionStyle: { font: "Bangers" } }),
	);

	await act(() =>
		vi.waitFor(() => expect(page.textContent).toContain("404 Not Found")),
	);
});
