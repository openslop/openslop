import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TooltipProvider } from "@/components/ui/tooltip";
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
vi.mock("../use-export", () => ({
	useExport: () => ({
		state: { status: "idle" },
		exportVideo: vi.fn(),
		reset: vi.fn(),
		open: false,
		setOpen: vi.fn(),
	}),
}));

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
});
