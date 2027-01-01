// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { click, clickButton } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import { runRender } from "@/lib/render/render-client";
import { ExportButton } from "../export-button";

let series: unknown[] = [];
let generating = false;
let sloppyBusy = false;

vi.mock("../render-layout-context", () => ({
	useLayout: () => ({ layout: { series }, ready: false }),
}));
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useQueueSelector: (select: (q: { isBusy: () => boolean }) => unknown) =>
		select({ isBusy: () => generating }),
}));
vi.mock("@/app/components/sloppy/sloppy-provider", () => ({
	useSloppy: () => ({ loading: sloppyBusy }),
}));
vi.mock("@/lib/render/render-client", () => ({ runRender: vi.fn() }));

const exportButton = (
	over: { generating?: boolean; empty?: boolean; sloppyBusy?: boolean } = {},
) => {
	generating = over.generating ?? false;
	sloppyBusy = over.sloppyBusy ?? false;
	series = over.empty ? [] : [{}];
	return (
		<TooltipProvider>
			<ExportButton />
		</TooltipProvider>
	);
};

const render = (over?: Parameters<typeof exportButton>[0]) =>
	renderToStaticMarkup(exportButton(over));

describe("ExportButton", () => {
	it("is enabled while the preview is still loading its assets", () => {
		expect(render()).not.toContain('aria-disabled="true"');
	});

	it("waits for every element to finish generating", () => {
		expect(render({ generating: true })).toContain('aria-disabled="true"');
	});

	it("has nothing to export from an empty layout", () => {
		expect(render({ empty: true })).toContain('aria-disabled="true"');
	});

	it("waits for Sloppy to finish, even with every element generated", () => {
		expect(render({ sloppyBusy: true })).toContain('aria-disabled="true"');
	});
});

describe("the export popover", () => {
	let root: Root;

	beforeEach(async () => {
		root = createRoot(document.body.appendChild(document.createElement("div")));
		act(() => root.render(exportButton()));
		await click('button[aria-label="Export"]');
	});

	afterEach(() => act(() => root.unmount()));

	const startExport = () => clickButton("Export", '[role="dialog"]');

	it("renders the video and offers the finished file to download", async () => {
		vi.mocked(runRender).mockImplementation(async function* () {
			yield { type: "done", url: "https://cdn/out.mp4", size: 1024 };
		});

		await startExport();

		expect(runRender).toHaveBeenCalledExactlyOnceWith(
			{ series: [{}] },
			"1080p",
		);
		expect(document.querySelector<HTMLAnchorElement>("a[download]")?.href).toBe(
			"https://cdn/out.mp4",
		);
	});

	it("renders the video at the resolution picked", async () => {
		await click('[aria-label="Resolution"]');
		const option = [
			...document.querySelectorAll<HTMLElement>('[role="option"]'),
		].find(({ textContent }) => textContent === "4K");
		await act(async () => option?.click());

		await startExport();

		expect(runRender).toHaveBeenCalledExactlyOnceWith({ series: [{}] }, "4K");
	});

	it("can export again once a video is done", async () => {
		vi.mocked(runRender).mockImplementation(async function* () {
			yield { type: "done", url: "https://cdn/out.mp4", size: 1024 };
		});
		await startExport();

		await clickButton("Export again");
		await startExport();

		expect(runRender).toHaveBeenCalledTimes(2);
	});

	it("says why an export failed, and can start it again", async () => {
		vi.mocked(runRender).mockImplementation(async function* () {
			yield { type: "progress", progress: 0.4 };
			throw new Error("Lambda timed out");
		});

		await startExport();
		expect(document.querySelector('[role="alert"]')?.textContent).toBe(
			"Lambda timed out",
		);

		await startExport();
		expect(runRender).toHaveBeenCalledTimes(2);
	});
});
