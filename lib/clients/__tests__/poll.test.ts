import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, UnreachableError } from "../http";
import { awaitCompletion, pollUpdates } from "../poll";

type Job = { status: string; url?: string };

function makeJob(status: string, url?: string): Job {
	return { status, url };
}

const isDone = (j: Job) => j.status === "completed";

afterEach(() => {
	vi.useRealTimers();
});

describe("awaitCompletion", () => {
	it("returns immediately when job is already completed", async () => {
		const poll = vi
			.fn()
			.mockResolvedValue(makeJob("completed", "https://x.com/v.mp4"));
		const result = await awaitCompletion(poll, isDone);
		expect(result.status).toBe("completed");
		expect(result.url).toBe("https://x.com/v.mp4");
		expect(poll).toHaveBeenCalledTimes(1);
	});

	it("polls until job completes", async () => {
		const poll = vi
			.fn()
			.mockResolvedValueOnce(makeJob("processing"))
			.mockResolvedValueOnce(makeJob("processing"))
			.mockResolvedValueOnce(makeJob("completed", "https://x.com/done.mp4"));

		const result = await awaitCompletion(poll, isDone, 10);
		expect(result.status).toBe("completed");
		expect(poll).toHaveBeenCalledTimes(3);
	});

	it("collects a job that finished during half an hour offline", async () => {
		vi.useFakeTimers();
		const done = makeJob("completed");
		const backOnlineAt = Date.now() + 30 * 60_000;
		const poll = async () => {
			if (Date.now() < backOnlineAt)
				throw new UnreachableError(new TypeError());
			return done;
		};

		const settled = awaitCompletion(poll, isDone);
		await vi.runAllTimersAsync();

		expect(await settled).toBe(done);
	});

	it("gives up when every request hits a server error", async () => {
		const error = new ApiError("Internal Server Error", null, 500);
		const poll = vi.fn().mockRejectedValue(error);
		await expect(awaitCompletion(poll, isDone, 0)).rejects.toBe(error);
		expect(poll).toHaveBeenCalledTimes(24);
	});

	it("resets the failure count once the server answers", async () => {
		const serverError = new ApiError("Internal Server Error", null, 500);
		const poll = vi.fn();
		for (let i = 0; i < 23; i++) poll.mockRejectedValueOnce(serverError);
		poll.mockResolvedValueOnce(makeJob("processing"));
		for (let i = 0; i < 23; i++) poll.mockRejectedValueOnce(serverError);
		poll.mockResolvedValueOnce(makeJob("completed"));

		const result = await awaitCompletion(poll, isDone, 0);
		expect(result.status).toBe("completed");
		expect(poll).toHaveBeenCalledTimes(48);
	});

	it("propagates errors the request itself caused", async () => {
		const poll = vi
			.fn()
			.mockRejectedValue(new ApiError("Not found", null, 404));
		await expect(awaitCompletion(poll, isDone)).rejects.toThrow("Not found");
		expect(poll).toHaveBeenCalledTimes(1);
	});
});

describe("pollUpdates", () => {
	it("yields every answer, skipping the requests that never arrived", async () => {
		const poll = vi
			.fn<() => Promise<Job>>()
			.mockResolvedValueOnce(makeJob("processing"))
			.mockRejectedValueOnce(new UnreachableError(new TypeError()))
			.mockResolvedValueOnce(makeJob("completed"));
		const seen: Job[] = [];
		for await (const job of pollUpdates(poll, 0)) {
			seen.push(job);
			if (job.status === "completed") break;
		}
		expect(seen.map((job) => job.status)).toEqual(["processing", "completed"]);
		expect(poll).toHaveBeenCalledTimes(3);
	});
});
