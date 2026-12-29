import { describe, expect, it, vi, beforeEach } from "vitest";
import { createAssetRouteHandler } from "../asset-routes";
import { createJob } from "../jobs";
import { BYOK } from "../route-families";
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

const mockGetUser = vi.fn();
vi.mock("../auth", () => ({
	getUser: () => mockGetUser(),
}));

beforeEach(() => {
	mockGetUser.mockResolvedValue({ id: "user-1" });
});

describe("createAssetRouteHandler", () => {
	it.each([
		[
			"image",
			{
				prompt: "a cat",
				provider: "runware",
				model: "Seedream 5 Lite",
				resolution: "1440p",
				width: 2560,
				height: 1440,
				format: "png",
				referenceImages: ["https://img/style.png"],
				characterAssets: [{ name: "Sol", avatarUrl: "https://img/sol.png" }],
			},
		],
		[
			"speech",
			{
				prompt: "hello",
				provider: "cartesia",
				model: "Sonic 3.6",
				voiceId: "voice-1",
				speed: "fast",
				emotion: "excited",
			},
		],
	])("queues %s with every setting the user picked", async (type, body) => {
		vi.mocked(createJob).mockResolvedValue({ id: "job-1" });

		await createAssetRouteHandler(BYOK)(
			new NextRequest(`http://localhost/api/third-party/${type}`, {
				method: "POST",
				body: JSON.stringify(body),
			}),
			{ params: Promise.resolve({ type }) },
		);

		expect(vi.mocked(createJob).mock.lastCall?.[0].request).toEqual(body);
	});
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

	it("returns the job view to the user whose job it is", async () => {
		mockGetJob.mockImplementation(async (_jobId: string, userId: string) =>
			userId === "user-1" ? storedJob(0) : null,
		);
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
