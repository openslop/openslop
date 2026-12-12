import { beforeEach, describe, expect, it, vi } from "vitest";
import { AssetBundle } from "@/lib/api/asset-bundle";
import { ChargedError } from "@/lib/providers/base";

const mockLoadJobForProcessing = vi.fn();
const mockClaimJob = vi.fn();
const mockUpdateJob = vi.fn();
const mockRecordElementVersion = vi.fn();
vi.mock("@/lib/api/jobs", async (importOriginal) => ({
	jobElement: (await importOriginal<typeof import("@/lib/api/jobs")>())
		.jobElement,
	loadJobForProcessing: (...args: unknown[]) =>
		mockLoadJobForProcessing(...args),
	claimJob: (...args: unknown[]) => mockClaimJob(...args),
	updateJob: (...args: unknown[]) => mockUpdateJob(...args),
	recordElementVersion: (...args: unknown[]) =>
		mockRecordElementVersion(...args),
}));

const mockGenerate = vi.fn();
const mockSubmit = vi.fn();
const mockPoll = vi.fn();
const mockProviderForPick = vi.fn();
vi.mock("@/lib/api/route-families", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/api/route-families")>()),
	providerForPick: (...args: unknown[]) => mockProviderForPick(...args),
}));

const logger = vi.hoisted(() => ({ error: vi.fn(), warn: vi.fn() }));
vi.mock("@/lib/api/logger", () => ({ logger }));

const { processQueuedJob } = await import("@/lib/api/process-job");

const JOB_ID = "job-1";

function pendingJob(ageMs = 0, provider = "runware") {
	return {
		status: "pending",
		id: JOB_ID,
		user_id: "user-1",
		connector_type: "image",
		request: { provider, model: "Seedream 5 Lite", prompt: "a cat" },
		metadata: {},
		created_at: new Date(Date.now() - ageMs).toISOString(),
	};
}

function videoJob(metadata: Record<string, unknown> = {}) {
	return {
		...pendingJob(),
		connector_type: "video",
		request: {
			provider: "openslop",
			model: "Seedance 2 Fast",
			prompt: "a cat",
		},
		metadata,
	};
}

const VIDEO_VENDOR_PARAMS = {
	prompt: "a cat",
	model: "bytedance:seedance@2.0-fast",
};

describe("processQueuedJob", () => {
	beforeEach(() => {
		mockClaimJob.mockResolvedValue(true);
		mockUpdateJob.mockResolvedValue(undefined);
		mockProviderForPick.mockResolvedValue({
			generate: mockGenerate,
			submit: mockSubmit,
			poll: mockPoll,
		});
		mockGenerate.mockResolvedValue({ output: {}, costUsd: 0 });
		mockPoll.mockResolvedValue({ kind: "pending" });
	});

	it.each(["completed", "failed"])(
		"skips a job that already %s",
		async (status) => {
			mockLoadJobForProcessing.mockResolvedValue({ status });

			await processQueuedJob(JOB_ID);

			expect(mockClaimJob).not.toHaveBeenCalled();
			expect(mockProviderForPick).not.toHaveBeenCalled();
			expect(mockUpdateJob).not.toHaveBeenCalled();
		},
	);

	it("acknowledges a message whose job does not exist", async () => {
		mockLoadJobForProcessing.mockResolvedValue(null);

		await expect(processQueuedJob(JOB_ID)).resolves.toBeNull();

		expect(mockClaimJob).not.toHaveBeenCalled();
		expect(mockProviderForPick).not.toHaveBeenCalled();
	});

	it.each(["pending", "processing"])(
		"fails a %s job past the deadline without running it again",
		async (status) => {
			mockLoadJobForProcessing.mockResolvedValue({
				...pendingJob(60 * 60_000),
				status,
			});

			await expect(processQueuedJob(JOB_ID)).resolves.toBeNull();

			expect(mockGenerate).not.toHaveBeenCalled();
			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
				status: "failed",
				error: expect.stringContaining("timed out"),
			});
		},
	);

	describe("claiming", () => {
		it("claims the job, runs it on the vendor's model id and stores the result with its cost", async () => {
			mockLoadJobForProcessing.mockResolvedValue(pendingJob());
			mockGenerate.mockResolvedValue({ output: { url: "u" }, costUsd: 0.18 });

			await expect(processQueuedJob(JOB_ID)).resolves.toBeNull();

			expect(mockClaimJob).toHaveBeenCalledExactlyOnceWith(JOB_ID);
			expect(mockGenerate).toHaveBeenCalledExactlyOnceWith({
				prompt: "a cat",
				model: "bytedance:seedream@5.0-lite",
			});
			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
				status: "completed",
				result: { url: "u" },
				cost_usd: 0.18,
			});
		});

		it("runs the job once when two deliveries of one job race", async () => {
			mockLoadJobForProcessing.mockResolvedValue(pendingJob());
			mockClaimJob.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

			const outcomes = await Promise.allSettled([
				processQueuedJob(JOB_ID),
				processQueuedJob(JOB_ID),
			]);

			expect(mockGenerate).toHaveBeenCalledTimes(1);
			expect(outcomes.map((o) => o.status).sort()).toEqual([
				"fulfilled",
				"rejected",
			]);
		});

		it("throws without running the job when another delivery holds it", async () => {
			mockLoadJobForProcessing.mockResolvedValue({
				...pendingJob(),
				status: "processing",
			});

			await expect(processQueuedJob(JOB_ID)).rejects.toThrow(
				"held by another delivery",
			);

			expect(mockClaimJob).not.toHaveBeenCalled();
			expect(mockGenerate).not.toHaveBeenCalled();
			expect(mockUpdateJob).not.toHaveBeenCalled();
		});

		it("throws without running the job when the claim is lost", async () => {
			mockLoadJobForProcessing.mockResolvedValue(pendingJob());
			mockClaimJob.mockResolvedValue(false);

			await expect(processQueuedJob(JOB_ID)).rejects.toThrow(
				"held by another delivery",
			);

			expect(mockGenerate).not.toHaveBeenCalled();
			expect(mockUpdateJob).not.toHaveBeenCalled();
		});
	});

	describe("video", () => {
		it("submits upstream without polling a job it just created, and checkpoints the upstream id", async () => {
			mockLoadJobForProcessing.mockResolvedValue(videoJob());
			mockSubmit.mockResolvedValue("upstream-9");

			await expect(processQueuedJob(JOB_ID)).resolves.toEqual({
				delaySeconds: expect.any(Number),
			});

			expect(mockSubmit).toHaveBeenCalledExactlyOnceWith(VIDEO_VENDOR_PARAMS);
			expect(mockPoll).not.toHaveBeenCalled();
			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
				status: "pending",
				metadata: { providerJobId: "upstream-9" },
			});
		});

		it("advances the recorded upstream job without resubmitting", async () => {
			mockLoadJobForProcessing.mockResolvedValue(
				videoJob({ providerJobId: "upstream-1" }),
			);

			await expect(processQueuedJob(JOB_ID)).resolves.toEqual({
				delaySeconds: expect.any(Number),
			});

			expect(mockSubmit).not.toHaveBeenCalled();
			expect(mockPoll).toHaveBeenCalledExactlyOnceWith(
				"upstream-1",
				VIDEO_VENDOR_PARAMS,
			);
			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
				status: "pending",
				metadata: { providerJobId: "upstream-1" },
			});
		});

		it("completes with the re-hosted bundle once upstream reports a video", async () => {
			mockLoadJobForProcessing.mockResolvedValue(
				videoJob({ providerJobId: "upstream-1" }),
			);
			const asset = { result: { video: "output.mp4" } };
			mockPoll.mockResolvedValue({ kind: "ready", asset, costUsd: 0.2 });

			await expect(processQueuedJob(JOB_ID)).resolves.toBeNull();

			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
				status: "completed",
				result: asset,
				cost_usd: 0.25,
			});
			expect(mockRecordElementVersion).not.toHaveBeenCalled();
		});

		describe("tied to an element", () => {
			const INPUTS = {
				prompt: "a cat",
				attributes: { duration: 5 },
				reads: {},
				dependencies: { startFrame: "https://img/frame.png" },
			};
			const ELEMENT = {
				project_id: "project-1",
				element_id: "shot-1",
				element_type: "video",
				inputs: INPUTS,
			};
			const bundle = {
				id: "bundle-1",
				type: "video",
				provider: "openslop",
				result: { video: "output.mp4" },
				metadata: { durationSec: 5 },
			};

			it("records the version on its element when the video completes", async () => {
				mockLoadJobForProcessing.mockResolvedValue({
					...videoJob({ providerJobId: "upstream-1" }),
					...ELEMENT,
				});
				mockPoll.mockResolvedValue({
					kind: "ready",
					asset: bundle,
					costUsd: 0.2,
				});

				await processQueuedJob(JOB_ID);

				expect(mockRecordElementVersion).toHaveBeenCalledExactlyOnceWith(
					"project-1",
					{
						elementId: "shot-1",
						elementType: "video",
						connectorType: "video",
						inputs: INPUTS,
						result: {
							videoUrl: `${AssetBundle.buildUrl("video", "openslop", "bundle-1")}/output.mp4`,
							durationSec: 5,
							costUsd: 0.25,
						},
						pinned: false,
					},
				);
			});

			it("leaves an image's version to the browser", async () => {
				mockLoadJobForProcessing.mockResolvedValue({
					...pendingJob(),
					...ELEMENT,
					element_type: "image",
				});
				mockGenerate.mockResolvedValue({ output: bundle, costUsd: 0 });

				await processQueuedJob(JOB_ID);

				expect(mockUpdateJob).toHaveBeenCalledWith(
					JOB_ID,
					expect.objectContaining({ status: "completed" }),
				);
				expect(mockRecordElementVersion).not.toHaveBeenCalled();
			});
		});

		it("fails the job when upstream reports the generation failed", async () => {
			mockLoadJobForProcessing.mockResolvedValue(
				videoJob({ providerJobId: "upstream-1" }),
			);
			mockPoll.mockResolvedValue({ kind: "failed" });

			await expect(processQueuedJob(JOB_ID)).rejects.toThrow(
				"Video generation failed",
			);

			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
				status: "failed",
				error: "Video generation failed",
			});
		});
		it("fails the job when its recorded upstream id is corrupt", async () => {
			mockLoadJobForProcessing.mockResolvedValue(
				videoJob({ providerJobId: 42 }),
			);

			await expect(processQueuedJob(JOB_ID)).rejects.toThrow();

			expect(mockSubmit).not.toHaveBeenCalled();
			expect(mockPoll).not.toHaveBeenCalled();
			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
				status: "failed",
				error: expect.any(String),
			});
		});
	});

	it("fails the job with the provider's reason on the first error, and logs the whole error", async () => {
		mockLoadJobForProcessing.mockResolvedValue(pendingJob());
		const failure = new Error("provider down");
		mockGenerate.mockRejectedValue(failure);

		await expect(processQueuedJob(JOB_ID)).rejects.toBe(failure);

		expect(logger.error).toHaveBeenCalledWith(failure, expect.any(String));
		expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
			status: "failed",
			error: "provider down",
		});
	});

	it("fails the job when its provider can't be reached", async () => {
		mockLoadJobForProcessing.mockResolvedValue(pendingJob());
		mockProviderForPick.mockRejectedValue(new Error("No runware key"));

		await expect(processQueuedJob(JOB_ID)).rejects.toThrow("No runware key");

		expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
			status: "failed",
			error: "No runware key",
		});
	});

	it("books the vendor's charge on a job that failed after the vendor was paid", async () => {
		mockLoadJobForProcessing.mockResolvedValue(pendingJob());
		const failure = new ChargedError(0.18, new Error("blob unavailable"));
		mockGenerate.mockRejectedValue(failure);

		await expect(processQueuedJob(JOB_ID)).rejects.toBe(failure);

		expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
			status: "failed",
			error: "blob unavailable",
			cost_usd: 0.18,
		});
	});

	describe("pricing", () => {
		it("charges a hosted job the vendor's cost plus the platform fee", async () => {
			mockLoadJobForProcessing.mockResolvedValue(pendingJob(0, "openslop"));
			mockGenerate.mockResolvedValue({ output: {}, costUsd: 0.2 });

			await processQueuedJob(JOB_ID);

			expect(mockUpdateJob).toHaveBeenCalledWith(
				JOB_ID,
				expect.objectContaining({ cost_usd: 0.25 }),
			);
		});

		it("charges a hosted job's paid-for failure the platform fee too", async () => {
			mockLoadJobForProcessing.mockResolvedValue(pendingJob(0, "openslop"));
			const failure = new ChargedError(0.2, new Error("blob unavailable"));
			mockGenerate.mockRejectedValue(failure);

			await expect(processQueuedJob(JOB_ID)).rejects.toBe(failure);

			expect(mockUpdateJob).toHaveBeenCalledWith(
				JOB_ID,
				expect.objectContaining({ cost_usd: 0.25 }),
			);
		});
	});

	it("picks the provider from the job row's user, connector type and request", async () => {
		const request = {
			provider: "elevenlabs",
			model: "Eleven Text to Sound v3",
			prompt: "rain",
		};
		mockLoadJobForProcessing.mockResolvedValue({
			...pendingJob(),
			connector_type: "sfx",
			request,
		});

		await processQueuedJob(JOB_ID);

		expect(mockProviderForPick).toHaveBeenCalledExactlyOnceWith(
			"user-1",
			"sfx",
			request,
		);
	});
});
