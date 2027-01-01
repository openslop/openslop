import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { readProjectCostedJobs, readProjectCostUsd } from "../project-cost";

const rpc = vi.fn();
const supabase = { rpc } as unknown as SupabaseClient;

describe("readProjectCostUsd", () => {
	it("reads what the project has spent", async () => {
		rpc.mockResolvedValue({ data: 0.42, error: null });

		expect(await readProjectCostUsd(supabase, "proj-1")).toBe(0.42);
		expect(rpc).toHaveBeenCalledWith("project_cost_usd", {
			project_id: "proj-1",
		});
	});

	it("reads a numeric sent as a string", async () => {
		rpc.mockResolvedValue({ data: "0.180000", error: null });

		expect(await readProjectCostUsd(supabase, "proj-1")).toBe(0.18);
	});

	it("throws when the query fails", async () => {
		rpc.mockResolvedValue({ data: null, error: { message: "db down" } });

		await expect(readProjectCostUsd(supabase, "proj-1")).rejects.toThrow(
			"Failed to read project cost: db down",
		);
	});
});

const ROW = {
	id: "job-1",
	connector_type: "text",
	status: "completed",
	request: { provider: "openslop", model: "Claude Sonnet" },
	cost_usd: 0.42,
	created_at: "2026-12-29T10:00:00Z",
};

const query = () => {
	const table = {
		select: vi.fn().mockReturnThis(),
		eq: vi.fn().mockReturnThis(),
		not: vi.fn().mockReturnThis(),
		order: vi.fn().mockReturnThis(),
		range: vi.fn(),
	};
	const from = vi.fn(() => table);
	return { table, from, client: { from } as unknown as SupabaseClient };
};

describe("readProjectCostedJobs", () => {
	it("reads costed jobs for the project, including text and failed jobs", async () => {
		const { table, from, client } = query();
		const failed = {
			...ROW,
			id: "job-2",
			connector_type: "image",
			status: "failed",
		};
		table.range.mockResolvedValue({ data: [ROW, failed], error: null });
		await expect(readProjectCostedJobs(client, "proj-1")).resolves.toEqual([
			ROW,
			failed,
		]);
		expect(from).toHaveBeenCalledWith("jobs");
		expect(table.eq).toHaveBeenCalledWith("project_id", "proj-1");
		expect(table.not).toHaveBeenCalledWith("cost_usd", "is", null);
		expect(table.order).toHaveBeenCalledWith("created_at", {
			ascending: false,
		});
	});

	it("returns an empty list when no jobs contributed cost", async () => {
		const { table, client } = query();
		table.range.mockResolvedValue({ data: [], error: null });
		await expect(readProjectCostedJobs(client, "proj-1")).resolves.toEqual([]);
	});

	it("reads beyond the first PostgREST page", async () => {
		const { table, client } = query();
		const first = Array.from({ length: 1000 }, (_, index) => ({
			...ROW,
			id: `job-${index}`,
		}));
		const last = { ...ROW, id: "job-1000" };
		table.range
			.mockResolvedValueOnce({ data: first, error: null })
			.mockResolvedValueOnce({ data: [last], error: null });
		await expect(readProjectCostedJobs(client, "proj-1")).resolves.toEqual([
			...first,
			last,
		]);
		expect(table.range.mock.calls).toEqual([
			[0, 999],
			[1000, 1999],
		]);
	});

	it("throws when the read fails", async () => {
		const { table, client } = query();
		table.range.mockResolvedValue({
			data: null,
			error: { message: "db down" },
		});
		await expect(readProjectCostedJobs(client, "proj-1")).rejects.toThrow(
			"db down",
		);
	});
});
