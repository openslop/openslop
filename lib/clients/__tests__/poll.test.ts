import { describe, expect, it, vi } from "vitest";
import { ApiError, UnreachableError } from "../http";
import { awaitCompletion, pollUpdates } from "../poll";

type Job = { status: string; url?: string };

const isDone = (j: Job) => j.status === "completed";

describe("awaitCompletion", () => {
	it("returns immediately when job is already completed", async () => {
		const poll = vi
			.fn()
			.mockResolvedValue({ status: "completed", url: "https://x.com/v.mp4" });
		const result = await awaitCompletion(poll, isDone);
		expect(result.status).toBe("completed");
		expect(result.url).toBe("https://x.com/v.mp4");
		expect(poll).toHaveBeenCalledTimes(1);
	});

	it("polls until job completes", async () => {
		const poll = vi
			.fn()
			.mockResolvedValueOnce({ status: "processing" })
			.mockResolvedValueOnce({ status: "processing" })
			.mockResolvedValueOnce({ status: "completed" });

		const result = await awaitCompletion(poll, isDone, 10);
		expect(result.status).toBe("completed");
		expect(poll).toHaveBeenCalledTimes(3);
	});

	it.each([
		{
			name: "never reaches the server",
			error: new UnreachableError(new TypeError()),
		},
		{
			name: "hits a server error",
			error: new ApiError("Internal Server Error", null, 500),
		},
	])("gives up when every request $name", async ({ error }) => {
		const poll = vi.fn().mockRejectedValue(error);
		await expect(awaitCompletion(poll, isDone, 0)).rejects.toBe(error);
		expect(poll).toHaveBeenCalledTimes(24);
	});

	it("resets the unreachable count once the server answers", async () => {
		const unreachable = new UnreachableError(new TypeError());
		const poll = vi.fn();
		for (let i = 0; i < 23; i++) poll.mockRejectedValueOnce(unreachable);
		poll.mockResolvedValueOnce({ status: "processing" });
		for (let i = 0; i < 23; i++) poll.mockRejectedValueOnce(unreachable);
		poll.mockResolvedValueOnce({ status: "completed" });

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
			.mockResolvedValueOnce({ status: "processing" })
			.mockRejectedValueOnce(new UnreachableError(new TypeError()))
			.mockResolvedValueOnce({ status: "completed" });
		const seen: Job[] = [];
		for await (const job of pollUpdates(poll, 0)) {
			seen.push(job);
			if (job.status === "completed") break;
		}
		expect(seen.map((job) => job.status)).toEqual(["processing", "completed"]);
		expect(poll).toHaveBeenCalledTimes(3);
	});
});
