// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Toaster } from "sonner";
import { click, clickButton } from "@/app/components/canvas/__tests__/_mount";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { runRender, type RenderUpdate } from "@/lib/render/render-client";
import { sleep } from "@/lib/utils";
import { useExport } from "../use-export";

vi.mock("@/lib/render/render-client", () => ({ runRender: vi.fn() }));

const DONE: RenderUpdate = {
	type: "done",
	url: "https://cdn/out.mp4",
	size: 1024,
};

let hook: ReturnType<typeof useExport>;
function Reader({ onRead }: { onRead: (value: typeof hook) => void }) {
	onRead(useExport());
	return null;
}

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

/** A render that reports `updates`, then stays in flight. */
function renderReports(...updates: RenderUpdate[]) {
	vi.mocked(runRender).mockImplementation(async function* () {
		yield* updates;
		await new Promise(() => {});
	});
}

/** A render that gets going, then fails at a later poll. */
function renderFails(message: string) {
	vi.mocked(runRender).mockImplementation(async function* () {
		yield { type: "progress", progress: 0.4 };
		await sleep(1_000);
		throw new Error(message);
	});
}

const renderWithToaster = (exporting: ReactNode) =>
	act(() =>
		root.render(
			<>
				{exporting}
				<Toaster />
			</>,
		),
	);

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** React repaints once an act ends, and a toast takes three repaints to swap or leave. */
async function toastsSettle() {
	await pass(500);
	await pass(500);
	await pass(500);
}

async function startExport() {
	await act(async () => void hook.exportVideo(layoutOf([]), "4K"));
	await toastsSettle();
}

const progress = () =>
	container
		.querySelector('[role="progressbar"]')
		?.getAttribute("aria-valuenow");
const download = () =>
	container.querySelector<HTMLAnchorElement>("a[download]")?.href;
const toasts = () => container.querySelectorAll("[data-sonner-toast]");

beforeEach(async () => {
	vi.useFakeTimers();
	root = createRoot(container);
	renderWithToaster(<Reader onRead={(read) => (hook = read)} />);
	await toastsSettle();
});

afterEach(() => act(() => root.unmount()));

describe("useExport", () => {
	it("shows progress in a toast while the popover is closed", async () => {
		renderReports({ type: "progress", progress: 0.4 });

		await startExport();

		expect(progress()).toBe("40");
	});

	it("keeps the finished video in one toast until the user downloads it", async () => {
		renderReports({ type: "progress", progress: 0.4 }, DONE);

		await startExport();
		await pass(60_000);

		expect(toasts()).toHaveLength(1);
		expect(download()).toBe("https://cdn/out.mp4");

		await click("a[download]");
		await toastsSettle();
		expect(toasts()).toHaveLength(0);
	});

	it("opens the popover from the toast, which then leaves", async () => {
		renderReports({ type: "progress", progress: 0.4 });
		await startExport();

		await clickButton("View");
		await toastsSettle();

		expect(hook.open).toBe(true);
		expect(toasts()).toHaveLength(0);
	});

	it("raises no toast while the popover is open", async () => {
		renderReports(DONE);
		act(() => hook.setOpen(true));

		await startExport();

		expect(toasts()).toHaveLength(0);
	});

	it("swaps the progress toast for one that says why the export failed", async () => {
		renderFails("Lambda timed out");

		await startExport();
		await toastsSettle();

		expect(toasts()).toHaveLength(1);
		expect(toasts()[0].textContent).toContain("Lambda timed out");
	});

	it("clears the error toast when a new export starts", async () => {
		renderFails("Lambda timed out");
		await startExport();
		await toastsSettle();
		renderReports({ type: "progress", progress: 0.2 });

		await startExport();

		expect(toasts()).toHaveLength(1);
		expect(progress()).toBe("20");
	});

	it("returns to idle on reset and drops the toast", async () => {
		renderReports(DONE);
		await startExport();

		act(() => hook.reset());
		await toastsSettle();

		expect(hook.state).toEqual({ type: "idle" });
		expect(toasts()).toHaveLength(0);
	});

	it("drops the toast on unmount", async () => {
		renderReports({ type: "progress", progress: 0.4 });
		await startExport();

		renderWithToaster(null);
		await toastsSettle();

		expect(toasts()).toHaveLength(0);
	});
});
