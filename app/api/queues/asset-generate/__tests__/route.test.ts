import type { MessageMetadata, RetryHandler } from "@vercel/queue";
import { describe, expect, it, vi } from "vitest";

vi.mock("@vercel/queue", () => ({
	handleCallback:
		(
			handler: (message: unknown) => Promise<void>,
			options?: { retry: RetryHandler },
		) =>
		(message: unknown) =>
			handler(message).catch((error) =>
				options?.retry(error, { deliveryCount: 1 } as MessageMetadata),
			),
}));

const mockProcessQueuedJob = vi.fn();
vi.mock("@/lib/api/process-job", () => ({
	processQueuedJob: (...args: unknown[]) => mockProcessQueuedJob(...args),
}));

const mockEnqueueJob = vi.fn();
vi.mock("@/lib/api/job-queue", () => ({
	enqueueJob: (...args: unknown[]) => mockEnqueueJob(...args),
}));

const { POST } = await import("../route");
const deliver = POST as unknown as (message: unknown) => Promise<unknown>;

const JOB_ID = "8c69f697-4ea8-4d76-86e9-bfd1678f8bed";

describe("asset-generate queue callback", () => {
	it("queues the next delivery when the job asks for one", async () => {
		mockProcessQueuedJob.mockResolvedValue({ delaySeconds: 5 });

		await deliver({ jobId: JOB_ID });

		expect(mockProcessQueuedJob).toHaveBeenCalledExactlyOnceWith(JOB_ID);
		expect(mockEnqueueJob).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
			delaySeconds: 5,
		});
	});

	it("queues nothing once the job is settled", async () => {
		mockProcessQueuedJob.mockResolvedValue(null);

		await deliver({ jobId: JOB_ID });

		expect(mockEnqueueJob).not.toHaveBeenCalled();
	});

	it("asks for the message again soon when the next delivery can't be queued", async () => {
		mockProcessQueuedJob.mockResolvedValue({ delaySeconds: 5 });
		mockEnqueueJob.mockRejectedValue(new Error("queue unavailable"));

		expect(await deliver({ jobId: JOB_ID })).toEqual({
			afterSeconds: expect.any(Number),
		});
	});
});
