// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { click } from "../canvas/__tests__/_mount";
import { EditorToolbar } from "../editor-toolbar";
import { LeaveConfirmProvider } from "../leave-confirm-provider";

const state = vi.hoisted(() => ({
	generating: false,
	loading: false,
	writingScript: false,
	cancelAll: vi.fn(),
	stop: vi.fn(),
	run: vi.fn(),
}));

vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => ({
		cancelAll: state.cancelAll,
		isBusy: () => state.generating,
	}),
	useQueueSelector: (select: (queue: { isBusy: () => boolean }) => unknown) =>
		select({ isBusy: () => state.generating }),
}));

vi.mock("../project-cost-badge", () => ({ ToolbarProjectCost: () => null }));

vi.mock("@/lib/project/use-project", () => ({
	useProject: (select: (state: { title: string }) => unknown) =>
		select({ title: "Test project" }),
}));

vi.mock("../canvas/hooks/use-generate-all", () => ({
	useGenerateAll: () => ({
		status: { state: "pending", count: 1, stale: 0 },
		description: "Generate pending elements",
		run: state.run,
	}),
}));

vi.mock("../canvas/hooks/use-generate-scope", () => ({
	countPhrase: () => "Generate pending",
}));

vi.mock("../sloppy/sloppy-provider", () => ({
	useSloppy: () => ({
		loading: state.loading,
		writingScript: state.writingScript,
		stop: state.stop,
	}),
}));

vi.mock("next/link", () => import("./_link"));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

vi.mock("../player/export-button", () => ({ ExportButton: () => null }));

vi.mock("../user-profile", () => ({ default: () => null }));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => act(() => root.unmount()));

function renderToolbar(
	options: {
		generating?: boolean;
		loading?: boolean;
		writingScript?: boolean;
	} = {},
) {
	state.generating = options.generating ?? false;
	state.loading = options.loading ?? false;
	state.writingScript = options.writingScript ?? false;
	act(() =>
		root.render(
			<TooltipProvider>
				<LeaveConfirmProvider>
					<EditorToolbar
						key={`${state.generating}-${state.loading}-${state.writingScript}`}
					/>
				</LeaveConfirmProvider>
			</TooltipProvider>,
		),
	);
}

describe("EditorToolbar cancellation", () => {
	it("stops script writing and hides the button when writing ends", async () => {
		renderToolbar({ loading: true, writingScript: true });

		await click('button[aria-label="Cancel writing script"]');
		expect(state.stop).toHaveBeenCalledTimes(1);
		expect(state.cancelAll).not.toHaveBeenCalled();

		renderToolbar();
		expect(
			container.querySelector('button[aria-label="Cancel writing script"]'),
		).toBeNull();
	});

	it("keeps generation cancellation available", async () => {
		renderToolbar({ generating: true });

		await click('button[aria-label="Cancel generation"]');
		expect(state.cancelAll).toHaveBeenCalledTimes(1);
		expect(state.stop).not.toHaveBeenCalled();
	});

	it("keeps both cancel actions independent when both are active", async () => {
		renderToolbar({ generating: true, loading: true, writingScript: true });

		await click('button[aria-label="Cancel writing script"]');
		await click('button[aria-label="Cancel generation"]');
		expect(state.stop).toHaveBeenCalledTimes(1);
		expect(state.cancelAll).toHaveBeenCalledTimes(1);
	});

	it("shows no cancel action when neither operation is active", () => {
		renderToolbar();
		expect(container.querySelector('button[aria-label^="Cancel "]')).toBeNull();
	});
});

describe("EditorToolbar breadcrumb", () => {
	it("asks before leaving while media generates", async () => {
		renderToolbar({ generating: true });

		await click('nav[aria-label="Breadcrumb"] a');

		expect(document.querySelector("[role=alertdialog]")).not.toBeNull();
	});
});

describe("EditorToolbar generate all", () => {
	it("generates the pending elements when pressed", async () => {
		renderToolbar();

		await click('button[aria-label="Generate pending"]');

		expect(state.run).toHaveBeenCalledTimes(1);
	});

	it("generates nothing while Sloppy writes", async () => {
		renderToolbar({ loading: true });

		await click('button[aria-label="Writing…"]');

		expect(state.run).not.toHaveBeenCalled();
	});
});
