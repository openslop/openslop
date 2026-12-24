// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { click } from "@/app/components/canvas/__tests__/_mount";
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

const render = (
	over: { generating?: boolean; empty?: boolean; sloppyBusy?: boolean } = {},
) => {
	generating = over.generating ?? false;
	sloppyBusy = over.sloppyBusy ?? false;
	series = over.empty ? [] : [{}];
	return renderToStaticMarkup(
		<TooltipProvider>
			<ExportButton />
		</TooltipProvider>,
	);
};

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

	it("renders the video and offers the finished file to download", async () => {
		vi.mocked(runRender).mockImplementation(async function* () {
			yield { status: "done", url: "https://cdn/out.mp4", size: 1024 };
		});
		generating = false;
		sloppyBusy = false;
		series = [{}];
		const root = createRoot(
			document.body.appendChild(document.createElement("div")),
		);
		act(() =>
			root.render(
				<TooltipProvider>
					<ExportButton />
				</TooltipProvider>,
			),
		);

		await click('button[aria-label="Export"]');
		await click('[role="dialog"] > button');

		expect(runRender).toHaveBeenCalledExactlyOnceWith(
			{ series: [{}] },
			"1080p",
		);
		expect(document.querySelector<HTMLAnchorElement>("a[download]")?.href).toBe(
			"https://cdn/out.mp4",
		);
		act(() => root.unmount());
	});
});
