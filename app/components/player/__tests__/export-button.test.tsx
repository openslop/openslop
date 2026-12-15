import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ExportButton, exportBlocker } from "../export-button";

let series: unknown[] = [];
let generating = false;

vi.mock("../render-layout-context", () => ({
	useLayout: () => ({ layout: { series }, ready: false }),
}));
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useQueueSelector: (select: (q: { isBusy: () => boolean }) => unknown) =>
		select({ isBusy: () => generating }),
}));
vi.mock("@/app/components/sloppy/sloppy-provider", () => ({
	useSloppy: () => ({ loading: false }),
}));
vi.mock("../use-export", () => ({
	useExport: () => ({
		state: { status: "idle" },
		exportVideo: vi.fn(),
		reset: vi.fn(),
		open: false,
		setOpen: vi.fn(),
	}),
}));

const render = (overrides: { generating?: boolean; empty?: boolean } = {}) => {
	generating = overrides.generating ?? false;
	series = overrides.empty ? [] : [{}];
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
});

describe("exportBlocker", () => {
	it("blocks export while Sloppy is busy, even with every element generated", () => {
		expect(
			exportBlocker({ sloppyBusy: true, hasContent: true, generating: false }),
		).not.toBeNull();
	});
});
