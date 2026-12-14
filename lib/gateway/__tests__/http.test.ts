import { describe, expect, it, vi, beforeEach } from "vitest";
import { ZodError } from "zod";
import type { ModelRef } from "@/lib/connectors/types";
import { HttpAssetGateway } from "../http";

const HOSTED_IMAGE = {
	provider: "openslop",
	model: "Seedream 5 Lite",
} as const;
const BYOK_IMAGE = { provider: "runware", model: "Seedream 5 Lite" } as const;
const HOSTED_VIDEO = {
	provider: "openslop",
	model: "Seedance 2 Fast",
} as const;
const config = (model: ModelRef) => ({ model, projectId: "project-1" });

describe("HTTP gateways", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
	});

	describe("HttpAssetGateway", () => {
		it.each([
			[HOSTED_IMAGE, "/api/v1"],
			[BYOK_IMAGE, "/api/third-party"],
		] as const)("posts %o generations to %s", async (model, prefix) => {
			const submission = { jobId: "job-1", status: "pending" };
			fetchMock.mockResolvedValue(Response.json(submission));

			const gateway = new HttpAssetGateway(config(model), "image");

			expect(await gateway.generate({ prompt: "a cat" })).toEqual(submission);
			expect(fetchMock).toHaveBeenCalledWith(
				`${prefix}/image`,
				expect.objectContaining({ method: "POST" }),
			);
		});

		it("books the generation to its project", async () => {
			fetchMock.mockResolvedValue(
				Response.json({ jobId: "job-1", status: "pending" }),
			);

			await new HttpAssetGateway(config(HOSTED_IMAGE), "image").generate({
				prompt: "a cat",
			});

			expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
				prompt: "a cat",
				projectId: "project-1",
			});
		});

		it("polls the job it submitted", async () => {
			const poll = {
				jobId: "job-1",
				status: "completed",
				result: null,
				error: null,
				costUsd: 0.04,
			};
			fetchMock.mockResolvedValue(Response.json(poll));

			const gateway = new HttpAssetGateway(config(HOSTED_VIDEO), "video");

			expect(await gateway.poll("job-1")).toEqual(poll);
			expect(fetchMock).toHaveBeenCalledWith(
				`/api/jobs/job-1`,
				expect.objectContaining({ method: "GET" }),
			);
		});

		it("throws on a poll answer of the wrong shape", async () => {
			fetchMock.mockResolvedValue(Response.json({ jobId: "job-1" }));

			await expect(
				new HttpAssetGateway(config(HOSTED_VIDEO), "video").poll("job-1"),
			).rejects.toThrow(ZodError);
		});

		it("hands the abort signal to the poll request", async () => {
			fetchMock.mockResolvedValue(
				Response.json({
					jobId: "job-1",
					status: "processing",
					result: null,
					error: null,
					costUsd: null,
				}),
			);
			const { signal } = new AbortController();

			await new HttpAssetGateway(config(HOSTED_VIDEO), "video").poll(
				"job-1",
				signal,
			);

			expect(fetchMock).toHaveBeenCalledWith(
				`/api/jobs/job-1`,
				expect.objectContaining({ signal }),
			);
		});
	});
});
