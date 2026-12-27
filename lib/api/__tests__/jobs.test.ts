import { claimJob, createJob } from "../jobs";
import pick from "lodash/pick";
import { updateJob } from "../jobs";
import { describe, expect, it, vi } from "vitest";
import { LIVE_STATUSES } from "@/lib/gateway/base";
import { ASSET_CONNECTOR_TYPES } from "@/lib/connectors/types";
import { getJob, loadJobForProcessing } from "../jobs";

type Answer = { data: unknown; error: { message: string } | null };

const table = {
	answer: { data: null, error: null } as Answer,
	select: vi.fn(() => table),
	eq: vi.fn(() => table),
	in: vi.fn(() => table),
	maybeSingle: vi.fn(() => table),
	update: vi.fn(() => table),
	insert: vi.fn(() => table),
	single: vi.fn(() => table),
	then: (resolve: (answer: Answer) => void) => resolve(table.answer),
};

function answerWith(answer: Answer) {
	table.answer = answer;
}

vi.mock("@/lib/supabase/service", () => ({
	createServiceClient: () => ({
		from: () => table,
	}),
}));
vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({ from: () => table }),
}));

const JOB_ID = "00000000-0000-0000-0000-000000000001";

const STORED_JOB = {
	id: JOB_ID,
	user_id: "u1",
	project_id: null,
	connector_type: "image",
	status: "completed",
	request: { provider: "openslop", model: "Slop Image", prompt: "a cat" },
	result: null,
	metadata: {},
	error: null,
	cost_usd: 0.04,
	created_at: "2026-10-01T00:00:00.000Z",
	updated_at: "2026-10-01T00:00:01.000Z",
};

describe("updateJob", () => {
	it("writes only to a job that is still live, so a finished job stays finished", async () => {
		answerWith({ data: null, error: null });

		await updateJob(JOB_ID, { status: "failed", error: "Job timed out" });
		expect(table.eq).toHaveBeenCalledExactlyOnceWith("id", JOB_ID);
		expect(table.in).toHaveBeenCalledExactlyOnceWith("status", LIVE_STATUSES);
	});

	it("stores what a finished job made and what it cost", async () => {
		const result = {
			id: "b1",
			type: "image",
			provider: "runware",
			result: { image: "output.png" },
		};
		answerWith({ data: null, error: null });

		await updateJob(JOB_ID, { status: "completed", result, cost_usd: 0.05 });
		expect(table.update).toHaveBeenCalledExactlyOnceWith({
			status: "completed",
			result,
			cost_usd: 0.05,
		});
	});

	it("throws when the write fails", async () => {
		answerWith({ data: null, error: { message: "db down" } });

		await expect(updateJob(JOB_ID, { status: "failed" })).rejects.toThrow(
			"Failed to update job: db down",
		);
	});
});

describe("createJob", () => {
	it("stores whose job it is, its project, and the request that says who pays", async () => {
		const request = { provider: "openslop", model: "Muse Image" } as const;
		answerWith({ data: { id: JOB_ID }, error: null });

		await expect(
			createJob({
				userId: "u1",
				projectId: "p1",
				connectorType: "image",
				request,
			}),
		).resolves.toEqual({ id: JOB_ID });
		expect(table.insert).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({
				user_id: "u1",
				project_id: "p1",
				connector_type: "image",
				request,
			}),
		);
	});
});

describe("getJob", () => {
	it("reads only what the poll answers with, from the caller's asset jobs", async () => {
		const polled = pick(STORED_JOB, [
			"id",
			"connector_type",
			"status",
			"result",
			"error",
			"cost_usd",
			"created_at",
		]);
		answerWith({ data: polled, error: null });

		await expect(getJob(JOB_ID, "u1")).resolves.toEqual(polled);
		expect(table.eq.mock.calls).toEqual([
			["id", JOB_ID],
			["user_id", "u1"],
		]);
		expect(table.in).toHaveBeenCalledExactlyOnceWith(
			"connector_type",
			ASSET_CONNECTOR_TYPES,
		);
	});

	it("returns null when no job matches", async () => {
		answerWith({ data: null, error: null });

		await expect(getJob(JOB_ID, "u1")).resolves.toBeNull();
	});

	it("throws when the query fails", async () => {
		answerWith({ data: null, error: { message: "db down" } });

		await expect(getJob(JOB_ID, "u1")).rejects.toThrow(
			"Failed to load job: db down",
		);
	});
});

describe("claimJob", () => {
	it("claims a job only while it is still pending", async () => {
		answerWith({ data: [{ id: JOB_ID }], error: null });

		await expect(claimJob(JOB_ID)).resolves.toBe(true);
		expect(table.update).toHaveBeenCalledExactlyOnceWith({
			status: "processing",
		});
		expect(table.eq.mock.calls).toEqual([
			["id", JOB_ID],
			["status", "pending"],
		]);
	});

	it("loses the claim when another delivery already took the job", async () => {
		answerWith({ data: [], error: null });

		await expect(claimJob(JOB_ID)).resolves.toBe(false);
	});
});

describe("loadJobForProcessing", () => {
	it("reads the whole row the worker needs", async () => {
		answerWith({ data: STORED_JOB, error: null });

		await expect(loadJobForProcessing(JOB_ID)).resolves.toEqual(STORED_JOB);
	});

	it("rejects a booked text row, which no queue message should name", async () => {
		answerWith({
			data: { ...STORED_JOB, connector_type: "text" },
			error: null,
		});

		await expect(loadJobForProcessing(JOB_ID)).rejects.toThrow();
	});
});
