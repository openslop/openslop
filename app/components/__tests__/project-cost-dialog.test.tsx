// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CostedJob } from "@/lib/project/project-cost";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ToolbarProjectCost } from "../project-cost-dialog";
import { click } from "../canvas/__tests__/_mount";

const state = vi.hoisted(() => ({
	jobs: [] as CostedJob[],
	readGate: null as Promise<void> | null,
	watches: new Set<() => void>(),
}));

vi.mock("@number-flow/react", () => ({
	default: ({ value }: { value: number }) => (
		<span>
			{new Intl.NumberFormat("en-US", {
				style: "currency",
				currency: "USD",
			}).format(value)}
		</span>
	),
}));

vi.mock("@/lib/supabase/client", () => ({
	createClient: () => {
		let reload: (() => void) | undefined;
		const channel = {
			on: (_event: string, _filter: object, callback: () => void) => {
				reload = callback;
				state.watches.add(callback);
				return channel;
			},
			subscribe: () => channel,
		};
		const query = {
			select: () => query,
			eq: () => query,
			not: () => query,
			order: () => query,
			range: async () => {
				await state.readGate;
				return { data: state.jobs, error: null };
			},
		};
		return {
			rpc: async () => ({
				data: state.jobs.reduce((sum, job) => sum + job.cost_usd, 0),
				error: null,
			}),
			from: () => query,
			channel: () => channel,
			realtime: { setAuth: async () => {} },
			removeChannel: async () => {
				if (reload) state.watches.delete(reload);
			},
		};
	},
}));

const JOB: CostedJob = {
	id: "job-1",
	connector_type: "image",
	status: "completed",
	request: { provider: "openslop", model: "Flux" },
	cost_usd: 0.42,
	created_at: "2026-12-29T10:00:00Z",
};

const TRIGGER = 'button[aria-haspopup="dialog"]';
const dialog = () => document.body.querySelector('[role="dialog"]');
let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
	state.jobs = [];
	state.readGate = null;
	state.watches.clear();
	container = document.body.appendChild(document.createElement("div"));
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
	container.remove();
});

async function render() {
	await act(async () =>
		root.render(
			<ProjectProvider
				projectId="project-1"
				initialScript=""
				initialTranscript={[]}
			>
				<TooltipProvider>
					<ToolbarProjectCost />
				</TooltipProvider>
			</ProjectProvider>,
		),
	);
}

describe("ToolbarProjectCost", () => {
	it("shows a busy state while costs load, then shows the jobs", async () => {
		const { promise, resolve } = Promise.withResolvers<void>();
		state.readGate = promise;
		state.jobs = [JOB];
		await render();
		await click(TRIGGER);
		expect(dialog()?.querySelector('[aria-busy="true"]')).not.toBeNull();
		expect(dialog()?.querySelector("tbody")).toBeNull();
		await act(async () => resolve());
		expect(dialog()?.querySelector('[aria-busy="true"]')).toBeNull();
		expect(dialog()?.querySelector("tbody")?.textContent).toContain("Flux");
	});
	it("opens an accessible dialog, shows the costed jobs and closes", async () => {
		state.jobs = [JOB];
		await render();
		expect(document.querySelector(TRIGGER)?.textContent).toContain(
			"Project cost",
		);
		expect(state.watches.size).toBe(1);
		await click(TRIGGER);
		expect(dialog()?.textContent).toContain("Project cost");
		expect(dialog()?.textContent).toContain("$0.42");
		expect(dialog()?.querySelector("tbody")?.textContent).toContain("Flux");
		expect(dialog()?.querySelector("tbody")?.textContent).toContain("Images");
		await click('[role="dialog"] button[aria-label="Close"]');
		expect(dialog()).toBeNull();
		expect(state.watches.size).toBe(1);
	});

	it("shows an empty state and refreshes the list and total when a job is billed", async () => {
		vi.useFakeTimers();
		await render();
		await click(TRIGGER);
		expect(dialog()?.querySelector("tbody")).toBeNull();
		expect(dialog()?.textContent).toContain("No project costs yet");
		state.jobs = [JOB];
		await act(async () => {
			for (const reload of state.watches) reload();
			await vi.advanceTimersByTimeAsync(1000);
		});
		expect(dialog()?.querySelector("tbody")?.textContent).toContain("Flux");
		expect(dialog()?.textContent).toContain("$0.42");
		expect(document.querySelector(TRIGGER)?.textContent).toContain("$0.42");
	});
});
