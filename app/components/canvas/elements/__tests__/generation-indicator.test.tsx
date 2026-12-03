// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ActiveStatus } from "@/lib/generation/element-generation";
import { GenerationIndicator } from "../generation-indicator";

const generating = (startedAt = Date.now()): ActiveStatus => ({
	state: "generating",
	startedAt,
});

const render = (node: React.ReactNode) =>
	renderToStaticMarkup(<TooltipProvider>{node}</TooltipProvider>);

describe("GenerationIndicator", () => {
	it("is a named status marker, not a disabled button", () => {
		const html = render(
			<GenerationIndicator status={generating()} queuedReason={null} />,
		);
		expect(html).toContain('role="status"');
		expect(html).toContain('aria-label="Generating 0s"');
		expect(html).not.toContain("<button");
		expect(html).not.toContain("disabled");
	});

	it.each([
		["queued", "Queued…"],
		["generating", "Generating 0s"],
	] as const)(
		"shows the %s label beside the icon on wide screens, hidden from screen readers",
		(state, label) => {
			const html = render(
				<GenerationIndicator
					status={state === "queued" ? { state } : generating()}
					queuedReason={null}
				/>,
			);
			const shown = html.match(
				/<span aria-hidden="true" class="([^"]*)">([^<]*)<\/span>/,
			);
			expect(shown?.[2]).toBe(label);
			expect(shown?.[1]).toContain("shimmer");
			expect(shown?.[1]).toMatch(/(^| )hidden( |$)/);
			expect(shown?.[1]).toContain("md:inline");
			expect(html).toContain(`aria-label="${label}"`);
		},
	);

	it("names what a queued element waits on, keeping the short label on screen", () => {
		const reason = "Waiting for the still frame";
		const html = render(
			<GenerationIndicator
				status={{ state: "queued" }}
				queuedReason={reason}
			/>,
		);
		expect(html).toContain(`aria-label="${reason}"`);
		expect(html).toMatch(/<span aria-hidden="true" class="[^"]*">Queued…</);
	});

	it("keeps the small indicator to its icon", () => {
		const html = render(
			<GenerationIndicator
				status={generating()}
				queuedReason={null}
				size="sm"
			/>,
		);
		const shown = html.match(/<span aria-hidden="true" class="([^"]*)">/);
		expect(shown?.[1]).toMatch(/(^| )hidden( |$)/);
		expect(shown?.[1]).not.toContain("md:inline");
	});
});

describe("GenerationIndicator clock", () => {
	const container = document.body.appendChild(document.createElement("div"));
	let root: Root;

	beforeEach(() => {
		vi.useFakeTimers();
		root = createRoot(container);
	});

	afterEach(() => {
		act(() => root.unmount());
		vi.useRealTimers();
	});

	const label = () =>
		container.querySelector('[role="status"]')?.getAttribute("aria-label");
	const shown = () =>
		container.querySelector('[role="status"] [aria-hidden="true"].shimmer')
			?.textContent;

	it("counts whole seconds from when the job started, on its own", async () => {
		vi.setSystemTime(10_000);
		await act(async () =>
			root.render(
				<TooltipProvider>
					<GenerationIndicator status={generating(7_000)} queuedReason={null} />
				</TooltipProvider>,
			),
		);
		expect(label()).toBe("Generating 3s");
		expect(shown()).toBe("Generating 3s");

		await act(() => vi.advanceTimersByTimeAsync(1_000));
		expect(label()).toBe("Generating 4s");
		expect(shown()).toBe("Generating 4s");
	});
});
