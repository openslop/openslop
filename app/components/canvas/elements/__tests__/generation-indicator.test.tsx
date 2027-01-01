// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GenerationIndicator } from "../generation-indicator";

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	vi.useFakeTimers();
	root = createRoot(container);
});

afterEach(() => act(() => root.unmount()));

const render = (props: ComponentProps<typeof GenerationIndicator>) =>
	act(() =>
		root.render(
			<TooltipProvider>
				<GenerationIndicator {...props} />
			</TooltipProvider>,
		),
	);

const label = () =>
	container.querySelector('[role="status"]')?.getAttribute("aria-label");
const shown = () => container.querySelector('[role="status"]')?.textContent;

describe("GenerationIndicator", () => {
	it("names what a queued element waits on, keeping the short label on screen", () => {
		render({
			job: { state: "queued" },
			queuedReason: "Waiting for the still frame",
		});

		expect(label()).toBe("Waiting for the still frame");
		expect(shown()).toBe("Queued…");
	});

	it("counts whole seconds from when the job started, on its own", async () => {
		vi.setSystemTime(10_000);
		render({
			job: { state: "generating", startedAt: 7_000 },
			queuedReason: null,
		});
		expect(label()).toBe("Generating 3s");
		expect(shown()).toBe("3s");

		await act(() => vi.advanceTimersByTimeAsync(1_000));
		expect(label()).toBe("Generating 4s");
		expect(shown()).toBe("4s");
	});
});
