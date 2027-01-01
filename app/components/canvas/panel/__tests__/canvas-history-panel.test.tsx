// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { clickButton } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import { content, fakeDocument } from "@/lib/project/__tests__/_document";
import {
	CanvasHistory,
	type CanvasVersionStorage,
} from "@/lib/project/canvas-history";
import { CanvasHistoryProvider } from "@/lib/project/canvas-history-provider";
import { CanvasHistoryPanel } from "../canvas-history-panel";

vi.mock("@/app/components/user-avatar", () => ({ UserAvatar: () => null }));
vi.mock("@/lib/user/use-account", () => ({ useAccount: () => null }));

let generating = false;
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useQueueSelector: (select: (q: unknown) => unknown) =>
		select({ isBusy: () => generating }),
}));

let sloppyBusy = false;
vi.mock("@/app/components/sloppy/sloppy-provider", () => ({
	useSloppy: () => ({ loading: sloppyBusy }),
}));

/** Three saved versions, newest first; the canvas holds edits not saved yet. */
function setUp() {
	const storage: CanvasVersionStorage = {
		list: () =>
			Promise.resolve(
				["v3", "v2", "v1"].map((id) => ({ id, updatedAt: "2026-11-01" })),
			),
		read: (id) => Promise.resolve(content(id)),
		create: () => Promise.reject(new Error("not saved in this test")),
		update: () => Promise.reject(new Error("not saved in this test")),
	};
	const document = fakeDocument("unsaved edits");
	return {
		storage,
		history: new CanvasHistory(storage, document),
		onCanvas: () => document.current().script,
	};
}

let root: Root;
let container: HTMLElement;

afterEach(() => {
	generating = false;
	sloppyBusy = false;
	act(() => root.unmount());
	container.remove();
});

async function open(history: CanvasHistory) {
	container = document.body.appendChild(document.createElement("div"));
	root = createRoot(container);
	await act(async () =>
		root.render(
			<TooltipProvider>
				<CanvasHistoryProvider history={history}>
					<CanvasHistoryPanel />
				</CanvasHistoryProvider>
			</TooltipProvider>,
		),
	);
}

const rows = () => Array.from(container.querySelectorAll("li"));
const pills = () => rows().map((row) => row.textContent?.includes("Current"));
const buttons = (row: number) =>
	Array.from(rows()[row]?.querySelectorAll("button") ?? []).map(
		(button) => button.textContent,
	);
const press = (row: number, label: string) =>
	clickButton(label, `li:nth-child(${row + 1})`);

describe("CanvasHistoryPanel", () => {
	it("says so when the history can't load, and lists it on Try again", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const { history, storage } = setUp();
		vi.spyOn(storage, "list").mockRejectedValueOnce(new Error("offline"));
		await open(history);
		expect(container.querySelector('[role="alert"]')).not.toBeNull();

		await clickButton("Try again");
		expect(rows()).toHaveLength(3);
	});

	it("previews the newest version like any other", async () => {
		const { history, onCanvas } = setUp();
		await open(history);
		await press(0, "View");
		expect(onCanvas()).toBe("v3");
		expect(history.getState().preview?.id).toBe("v3");
	});

	it("offers Restore on the previewed version only", async () => {
		const { history } = setUp();
		await open(history);
		await press(2, "View");
		expect(rows().map((_, row) => buttons(row))).toEqual([
			["View"],
			["View"],
			["Restore"],
		]);
	});

	it("keeps the previewed version on the canvas once restored", async () => {
		const { history, onCanvas } = setUp();
		await open(history);
		await press(2, "View");
		await press(2, "Restore");
		expect(onCanvas()).toBe("v1");
		expect(history.getState().preview).toBeNull();
	});

	it("holds View while a generation runs, since a preview would abort it", async () => {
		generating = true;
		const { history, onCanvas } = setUp();
		await open(history);
		await press(0, "View");
		expect(onCanvas()).toBe("unsaved edits");
		expect(history.getState().preview).toBeNull();
	});

	it("holds View while Sloppy works, since a preview would take the rest of its edits", async () => {
		sloppyBusy = true;
		const { history, onCanvas } = setUp();
		await open(history);
		await press(0, "View");
		expect(onCanvas()).toBe("unsaved edits");
		expect(history.getState().preview).toBeNull();
	});

	it("marks the top version Current, hiding it while another version is previewed", async () => {
		const { history } = setUp();
		await open(history);
		expect(pills()).toEqual([true, false, false]);

		await press(1, "View");
		expect(pills()).toEqual([false, false, false]);

		await act(async () => history.backToLatest());
		expect(pills()).toEqual([true, false, false]);
	});
});
