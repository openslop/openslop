import { describe, expect, it, vi, beforeEach } from "vitest";
import { ZodError } from "zod";
import type { ModelRef } from "@/lib/connectors/types";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { JOB_CANCELLED } from "../base";
import { awaitOutput, HttpAssetGateway, HttpTTSGateway } from "../http";

/** Routes are app-relative, so they parse against any origin. */
const parseUrl = (url: string) => new URL(url, "http://localhost");

const HOSTED_IMAGE = {
	provider: "openslop",
	model: "Seedream 5 Lite",
} as const;
const BYOK_IMAGE = { provider: "runware", model: "Seedream 5 Lite" } as const;
const HOSTED_VIDEO = {
	provider: "openslop",
	model: "Seedance 2.6 Flash",
} as const;
const HOSTED_TTS = { provider: "openslop", model: "Sonic 3.6" } as const;
const BYOK_TTS = { provider: "cartesia", model: "Sonic 3.6" } as const;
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

		it("ties the job to the element it generates for", async () => {
			fetchMock.mockResolvedValue(
				Response.json({ jobId: "job-1", status: "pending" }),
			);
			const element = {
				id: "shot-1",
				type: "video" as const,
				inputs: inputsFor("a cat"),
			};

			await new HttpAssetGateway(config(HOSTED_VIDEO), "video").generate(
				{ prompt: "a cat" },
				element,
			);

			expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
				element,
			});
		});
	});

	describe("awaitOutput", () => {
		const bundle = { id: "b1", type: "video", provider: "fal", result: {} };
		const settled = {
			jobId: "job-1",
			status: "completed",
			result: bundle,
			error: null,
			costUsd: 0.04,
		};

		it("polls the job with the abort signal and answers with what it made", async () => {
			fetchMock.mockResolvedValue(Response.json(settled));
			const { signal } = new AbortController();

			expect(await awaitOutput("job-1", signal)).toEqual({
				bundle,
				costUsd: 0.04,
			});
			expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
				"/api/jobs/job-1",
				expect.objectContaining({ method: "GET", signal }),
			);
		});

		describe("when aborted", () => {
			const cancelled = () =>
				fetchMock.mock.calls
					.filter(([, init]) => init.method === "DELETE")
					.map(([url]) => url);

			beforeEach(() => {
				fetchMock.mockImplementation(
					async (_url: string, { method, signal }: RequestInit) => {
						if (method === "DELETE") return new Response(null, { status: 204 });
						signal?.throwIfAborted();
						return new Promise(() => {});
					},
				);
			});

			it("cancels the job it is watching", () => {
				const controller = new AbortController();
				void awaitOutput("job-1", controller.signal);
				expect(cancelled()).toEqual([]);

				controller.abort(JOB_CANCELLED);

				expect(cancelled()).toEqual(["/api/jobs/job-1"]);
			});

			it("cancels a job whose submission answered after the abort", async () => {
				await expect(
					awaitOutput("job-1", AbortSignal.abort(JOB_CANCELLED)),
				).rejects.toThrow();

				expect(cancelled()).toEqual(["/api/jobs/job-1"]);
			});

			it("leaves the job running when it only stops watching", () => {
				const controller = new AbortController();
				void awaitOutput("job-1", controller.signal);

				controller.abort();

				expect(cancelled()).toEqual([]);
			});
		});

		it("throws the failure of a job that failed", async () => {
			fetchMock.mockResolvedValue(
				Response.json({
					...settled,
					status: "failed",
					result: null,
					error: "flagged",
				}),
			);

			await expect(awaitOutput("job-1")).rejects.toThrow("flagged");
		});

		it("throws on a poll answer of the wrong shape", async () => {
			fetchMock.mockResolvedValue(Response.json({ jobId: "job-1" }));

			await expect(awaitOutput("job-1")).rejects.toThrow(ZodError);
		});
	});

	describe("HttpTTSGateway", () => {
		it("searches voices with the query it was given", async () => {
			const voices = [
				{ id: "v1", name: "Alice", gender: "feminine", description: "Warm" },
			];
			fetchMock.mockResolvedValue(Response.json({ voices }));

			const gateway = new HttpTTSGateway(config(HOSTED_TTS));

			expect(
				await gateway.searchVoices({ gender: "feminine", limit: 5 }),
			).toEqual(voices);
			const url = parseUrl(fetchMock.mock.calls[0][0] as string);
			expect(url.pathname).toBe("/api/v1/speech/voices");
			expect(url.searchParams.get("gender")).toBe("feminine");
			expect(url.searchParams.get("limit")).toBe("5");
			expect(url.searchParams.get("provider")).toBe("openslop");
			expect(url.searchParams.get("model")).toBe("Sonic 3.6");
		});

		it("hands previews back as the vendor names them", async () => {
			const voices = [
				{
					id: "v1",
					name: "Alice",
					description: "Warm",
					previewUrl: "https://vendor/a.mp3",
				},
			];
			fetchMock.mockResolvedValue(Response.json({ voices }));

			await expect(
				new HttpTTSGateway(config(BYOK_TTS)).searchVoices({}),
			).resolves.toEqual(voices);
		});

		it("asks its own family for a voice's preview, naming the model", async () => {
			const preview = { url: "https://assets/preview.mp3", durationSec: 6 };
			fetchMock.mockResolvedValue(Response.json({ preview }));

			await expect(
				new HttpTTSGateway(config(BYOK_TTS)).voicePreview("v-sol"),
			).resolves.toEqual(preview);

			const url = parseUrl(fetchMock.mock.calls[0][0] as string);
			expect(url.pathname).toBe("/api/third-party/speech/voices/preview");
			expect(url.searchParams.get("voiceId")).toBe("v-sol");
			expect(url.searchParams.get("provider")).toBe("cartesia");
			expect(url.searchParams.get("model")).toBe("Sonic 3.6");
		});

		it("names its model when the key is the user's own", async () => {
			fetchMock.mockResolvedValue(Response.json({ voices: [] }));

			await new HttpTTSGateway(config(BYOK_TTS)).searchVoices({
				query: undefined,
			});

			const url = parseUrl(fetchMock.mock.calls[0][0] as string);
			expect(url.pathname).toBe("/api/third-party/speech/voices");
			expect(url.searchParams.get("provider")).toBe("cartesia");
			expect(url.searchParams.get("model")).toBe("Sonic 3.6");
			expect(url.searchParams.has("query")).toBe(false);
		});
	});
});
