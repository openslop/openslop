import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { jobCancelHandler, jobPollHandler } from "../asset-routes";

const mockGetJob = vi.fn();
const mockUpdateJob = vi.fn();
const mockCancelJob = vi.fn();
vi.mock("../jobs", () => ({
	cancelJob: (...args: unknown[]) => mockCancelJob(...args),
	createJob: vi.fn(),
	getJob: (...args: unknown[]) => mockGetJob(...args),
	updateJob: (...args: unknown[]) => mockUpdateJob(...args),
}));
vi.mock("../job-queue", () => ({ enqueueJob: vi.fn() }));

vi.mock("../logger", () => ({
	logger: { warn: vi.fn(), error: vi.fn() },
}));

const mockGetUser = vi.fn();
vi.mock("../auth", () => ({
	getUser: () => mockGetUser(),
}));

beforeEach(() => {
	mockGetUser.mockResolvedValue({ id: "user-1" });
});

describe("jobPollHandler", () => {
	const request = new NextRequest("http://localhost/api/jobs/bruh");

	function poll(jobId: string) {
		return jobPollHandler(request, { params: Promise.resolve({ jobId }) });
	}

	it("returns 404 for a malformed job id without querying the database", async () => {
		const res = await poll("bruh");
		expect(res.status).toBe(404);
		expect(mockGetJob).not.toHaveBeenCalled();
	});

	it("returns 404 for a well-formed id with no matching job", async () => {
		mockGetJob.mockResolvedValue(null);
		const res = await poll("00000000-0000-0000-0000-000000000000");
		expect(res.status).toBe(404);
	});

	it("returns 500 when the lookup fails", async () => {
		mockGetJob.mockRejectedValue(new Error("db error"));
		const res = await poll("00000000-0000-0000-0000-000000000000");
		expect(res.status).toBe(500);
	});

	function storedJob(ageMs: number) {
		return {
			id: "00000000-0000-0000-0000-000000000000",
			connector_type: "image",
			status: "pending",
			result: null,
			error: null,
			cost_usd: null,
			created_at: new Date(Date.now() - ageMs).toISOString(),
		};
	}

	it("returns the job view when the job exists", async () => {
		mockGetJob.mockResolvedValue(storedJob(0));
		const res = await poll("00000000-0000-0000-0000-000000000000");
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({
			jobId: "00000000-0000-0000-0000-000000000000",
			status: "pending",
			result: null,
			error: null,
			costUsd: null,
		});
	});

	it("reports what a finished job cost", async () => {
		mockGetJob.mockResolvedValue({
			...storedJob(0),
			status: "completed",
			cost_usd: 0.04,
		});
		const res = await poll("00000000-0000-0000-0000-000000000000");
		expect(await res.json()).toMatchObject({ costUsd: 0.04 });
	});

	it("fails a job past its deadline before reporting it", async () => {
		mockGetJob.mockResolvedValue(storedJob(60 * 60_000));
		mockUpdateJob.mockResolvedValue(undefined);
		const res = await poll("00000000-0000-0000-0000-000000000000");
		expect(await res.json()).toMatchObject({
			status: "failed",
			error: "Job timed out after 15 minutes",
		});
		expect(mockUpdateJob).toHaveBeenCalledOnce();
	});
});

describe("jobCancelHandler", () => {
	const jobId = "00000000-0000-0000-0000-000000000000";
	const cancel = () =>
		jobCancelHandler(
			new NextRequest(`http://localhost/api/jobs/${jobId}`, {
				method: "DELETE",
			}),
			{ params: Promise.resolve({ jobId }) },
		);

	it("cancels the caller's job", async () => {
		mockCancelJob.mockResolvedValue(true);

		expect((await cancel()).status).toBe(204);
		expect(mockCancelJob).toHaveBeenCalledExactlyOnceWith(jobId, "user-1");
	});

	it("returns 404 when the caller has no such job", async () => {
		mockCancelJob.mockResolvedValue(false);

		expect((await cancel()).status).toBe(404);
	});
});
