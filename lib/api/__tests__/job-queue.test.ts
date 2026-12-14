import { describe, expect, it, vi } from "vitest";
import vercel from "@/vercel.json";

const mockSend = vi.fn();
vi.mock("@vercel/queue", () => ({
	send: (...args: unknown[]) => mockSend(...args),
}));

const mockEnqueueLocal = vi.fn();
vi.mock("@/lib/api/local-queue", () => ({
	enqueueLocal: (...args: unknown[]) => mockEnqueueLocal(...args),
}));

const { enqueueJob } = await import("@/lib/api/job-queue");

const JOB_ID = "job-1";

describe("enqueueJob", () => {
	it("sends the job to the topic the queue route is subscribed to", async () => {
		const [trigger] =
			vercel.functions["app/api/queues/asset-generate/route.ts"]
				.experimentalTriggers;

		await enqueueJob(JOB_ID, { delaySeconds: 5 });

		expect(mockSend).toHaveBeenCalledExactlyOnceWith(
			trigger?.topic,
			{ jobId: JOB_ID },
			{ delaySeconds: 5 },
		);
		expect(mockEnqueueLocal).not.toHaveBeenCalled();
	});

	it("runs the job in process in local mode", async () => {
		vi.stubEnv("NEXT_PUBLIC_OPENSLOP_LOCAL", "1");

		await enqueueJob(JOB_ID, { delaySeconds: 5 });

		expect(mockEnqueueLocal).toHaveBeenCalledExactlyOnceWith(JOB_ID, {
			delaySeconds: 5,
		});
		expect(mockSend).not.toHaveBeenCalled();
	});
});
