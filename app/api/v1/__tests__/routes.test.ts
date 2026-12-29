import { BLOB_BASE_URL } from "@/lib/blob";
import { spyBundleStore } from "@/lib/providers/__tests__/_bundle-store";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { inputsFor } from "@/lib/generation/__tests__/_graph";

const mockTTSSearch = vi.fn();

vi.mock("@/lib/api/providers/openslop", () => ({
	hostedProviderFor: () => ({ search: mockTTSSearch }),
}));

const mockCreateJob = vi.fn();
const mockEnqueueJob = vi.fn();
const mockUpdateJob = vi.fn();
const mockReadBalance = vi.fn();
vi.mock("@/lib/user/balance", async (importOriginal) => ({
	...(await importOriginal()),
	readBalanceUsd: (...args: unknown[]) => mockReadBalance(...args),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));

const mockFindLiveElementJob = vi.fn();
vi.mock("@/lib/api/jobs", () => ({
	createJob: (...args: unknown[]) => mockCreateJob(...args),
	findLiveElementJob: (...args: unknown[]) => mockFindLiveElementJob(...args),
	updateJob: (...args: unknown[]) => mockUpdateJob(...args),
}));
vi.mock("@/lib/api/job-queue", () => ({
	enqueueJob: (...args: unknown[]) => mockEnqueueJob(...args),
}));

const mockStreamAgentTurn = vi.fn();
vi.mock("@/lib/api/agent-turn", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/api/agent-turn")>()),
	streamAgentTurn: (...args: unknown[]) => mockStreamAgentTurn(...args),
}));

vi.mock("@/lib/api/logger", () => ({
	logger: { error: vi.fn(), warn: vi.fn() },
}));

const mockOwnsProject = vi.fn();
vi.mock("@/lib/api/projects", () => ({
	ownsProject: (...args: unknown[]) => mockOwnsProject(...args),
}));

const mockGetUser = vi.fn();
vi.mock("@/lib/api/auth", () => ({
	getUser: () => mockGetUser(),
}));

/** The model each hosted route serves; a body with a prompt names it unless it says otherwise. */
const HOSTED_MODELS: Record<string, string> = {
	image: "Seedream 5 Lite",
	video: "Seedance 2 Fast",
	music: "Eleven Music v2.5",
	sound: "Eleven Text to Sound v3",
	speech: "Sonic 3.6",
};

function makeRequest(
	url: string,
	body?: Record<string, unknown>,
	method = "POST",
) {
	const type = url.split("/")[3] ?? "";
	const withModel =
		body && "prompt" in body ? { model: HOSTED_MODELS[type], ...body } : body;
	return new NextRequest(new URL(url, "http://localhost:3000"), {
		method,
		...(withModel ? { body: JSON.stringify(withModel) } : {}),
	});
}

type RoutePost = (req: NextRequest) => Promise<Response>;

const assetRoute = async (type: string): Promise<{ POST: RoutePost }> => {
	const { POST } = await import("@/app/api/v1/[type]/route");
	return { POST: (req) => POST(req, { params: Promise.resolve({ type }) }) };
};

const PROJECT_ID = "00000000-0000-4000-8000-000000000000";

describe("API routes", () => {
	beforeEach(() => {
		mockGetUser.mockResolvedValue({ id: "user-1" });
		mockCreateJob.mockResolvedValue({ id: "job-abc" });
		mockFindLiveElementJob.mockResolvedValue(null);
		mockReadBalance.mockResolvedValue(5);
		mockOwnsProject.mockResolvedValue(true);
	});

	describe("POST /api/v1/image", () => {
		it("enqueues a job and returns jobId", async () => {
			const { POST } = await assetRoute("image");
			const res = await POST(makeRequest("/api/v1/image", { prompt: "cat" }));
			const json = await res.json();

			expect(res.status).toBe(200);
			expect(json).toEqual({ jobId: "job-abc", status: "pending" });
			expect(mockCreateJob).toHaveBeenCalledWith({
				userId: "user-1",
				projectId: undefined,
				connectorType: "image",
				request: expect.objectContaining({ prompt: "cat" }),
			});
			expect(mockEnqueueJob).toHaveBeenCalledWith("job-abc");
		});

		it.each([0, -0.37])(
			"returns 402 and queues nothing at a balance of %s",
			async (balance) => {
				mockReadBalance.mockResolvedValue(balance);
				const { POST } = await assetRoute("image");
				const res = await POST(makeRequest("/api/v1/image", { prompt: "cat" }));

				expect(res.status).toBe(402);
				expect(mockCreateJob).not.toHaveBeenCalled();
			},
		);

		it("admits a job on any balance left", async () => {
			mockReadBalance.mockResolvedValue(0.01);
			const { POST } = await assetRoute("image");
			const res = await POST(makeRequest("/api/v1/image", { prompt: "cat" }));

			expect(res.status).toBe(200);
		});

		it("persists projectId and strips it from the provider request", async () => {
			const { POST } = await assetRoute("image");
			const res = await POST(
				makeRequest("/api/v1/image", { prompt: "cat", projectId: PROJECT_ID }),
			);
			expect(res.status).toBe(200);
			expect(mockOwnsProject).toHaveBeenCalledExactlyOnceWith(PROJECT_ID);
			const [[args]] = mockCreateJob.mock.calls;
			expect(args.projectId).toBe(PROJECT_ID);
			expect(args.request).not.toHaveProperty("projectId");
		});

		it("returns 404 and queues nothing for a project the caller cannot see", async () => {
			mockOwnsProject.mockResolvedValue(false);
			const { POST } = await assetRoute("image");
			const res = await POST(
				makeRequest("/api/v1/image", { prompt: "cat", projectId: PROJECT_ID }),
			);
			expect(res.status).toBe(404);
			expect(mockCreateJob).not.toHaveBeenCalled();
		});

		it("returns 400 for invalid projectId", async () => {
			const { POST } = await assetRoute("image");
			const res = await POST(
				makeRequest("/api/v1/image", {
					prompt: "cat",
					projectId: "not-a-uuid",
				}),
			);
			expect(res.status).toBe(400);
		});

		it("returns 401 when the user is not authenticated", async () => {
			mockGetUser.mockResolvedValue(null);
			const { POST } = await assetRoute("image");

			const res = await POST(makeRequest("/api/v1/image", { prompt: "cat" }));
			expect(res.status).toBe(401);
			expect(mockCreateJob).not.toHaveBeenCalled();
		});

		it("returns 400 for invalid model", async () => {
			const { POST } = await assetRoute("image");
			const res = await POST(
				makeRequest("/api/v1/image", { prompt: "cat", model: "bad-model" }),
			);
			expect(res.status).toBe(400);
			expect((await res.json()).error).toContain("Invalid model");
		});

		it("fails the job when it cannot be queued", async () => {
			mockEnqueueJob.mockRejectedValue(new Error("queue unavailable"));
			const { POST } = await assetRoute("image");
			const res = await POST(makeRequest("/api/v1/image", { prompt: "cat" }));
			expect(res.status).toBe(500);
			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith("job-abc", {
				status: "failed",
				error: expect.stringContaining("queue unavailable"),
			});
		});

		it("returns 400 for invalid referenceImages entry", async () => {
			const { POST } = await assetRoute("image");
			const res = await POST(
				makeRequest("/api/v1/image", {
					prompt: "a",
					referenceImages: ["not-a-data-uri"],
				}),
			);
			expect(res.status).toBe(400);
			expect((await res.json()).error).toContain("data URI or an HTTP");
		});
	});

	describe("POST /api/v1/video", () => {
		it("enqueues a video job", async () => {
			const { POST } = await assetRoute("video");
			const res = await POST(
				makeRequest("/api/v1/video", { prompt: "sunset" }),
			);
			expect(res.status).toBe(200);
			expect((await res.json()).jobId).toBe("job-abc");
			expect(mockCreateJob).toHaveBeenCalledWith(
				expect.objectContaining({ connectorType: "video" }),
			);
			expect(mockEnqueueJob).toHaveBeenCalledWith("job-abc");
		});

		describe("tied to an element", () => {
			const element = {
				id: "shot-1",
				type: "video",
				inputs: inputsFor("sunset"),
			};
			const post = async (body: Record<string, unknown>) => {
				const { POST } = await assetRoute("video");
				return POST(
					makeRequest("/api/v1/video", { prompt: "sunset", ...body }),
				);
			};

			it("records the element on the job, apart from the request", async () => {
				const res = await post({ projectId: PROJECT_ID, element });

				expect(res.status).toBe(200);
				const [[args]] = mockCreateJob.mock.calls;
				expect(args).toMatchObject({ projectId: PROJECT_ID, element });
				expect(args.request).not.toHaveProperty("element");
			});

			it("joins the job already making the element from these inputs", async () => {
				mockFindLiveElementJob.mockResolvedValue({ id: "job-live" });

				const res = await post({ projectId: PROJECT_ID, element });

				expect(await res.json()).toEqual({
					jobId: "job-live",
					status: "pending",
				});
				expect(mockFindLiveElementJob).toHaveBeenCalledWith(
					expect.objectContaining({
						userId: "user-1",
						projectId: PROJECT_ID,
						connectorType: "video",
						element,
					}),
				);
				expect(mockCreateJob).not.toHaveBeenCalled();
				expect(mockEnqueueJob).not.toHaveBeenCalled();
			});

			it("refuses an element outside a project", async () => {
				const res = await post({ element });

				expect(res.status).toBe(400);
				expect((await res.json()).error).toContain("element needs a projectId");
				expect(mockCreateJob).not.toHaveBeenCalled();
			});
		});

		it("coerces string duration/width/height into numbers", async () => {
			const { POST } = await assetRoute("video");
			const res = await POST(
				makeRequest("/api/v1/video", {
					prompt: "sunset",
					duration: "5",
					width: "1280",
					height: "720",
				}),
			);
			expect(res.status).toBe(200);
			expect(mockCreateJob).toHaveBeenCalledWith(
				expect.objectContaining({
					request: expect.objectContaining({
						duration: 5,
						width: 1280,
						height: 720,
					}),
				}),
			);
		});
	});

	it.each([
		["music", { prompt: "jazz" }],
		["sound", { prompt: "explosion" }],
		["speech", { prompt: "hi", voiceId: "v1" }],
	])("enqueues a %s job", async (type, body) => {
		const { POST } = await assetRoute(type);
		const res = await POST(makeRequest(`/api/v1/${type}`, body));

		expect(res.status).toBe(200);
		expect((await res.json()).jobId).toBe("job-abc");
		expect(mockCreateJob).toHaveBeenCalledWith(
			expect.objectContaining({ connectorType: type }),
		);
		expect(mockEnqueueJob).toHaveBeenCalledWith("job-abc");
	});

	it.each([
		[
			"captions",
			{
				model: "Scribe v3",
				mediaUrl: `${BLOB_BASE_URL}/assets/upload/user/a1/clip.mp4`,
			},
		],
		[
			"music",
			{
				prompt: "jazz",
				vocals: "true",
				lyrics: "Morning light",
				durationSeconds: 30,
			},
		],
	])("keeps everything a %s request asked for", async (type, body) => {
		const { POST } = await assetRoute(type);
		await POST(makeRequest(`/api/v1/${type}`, body));

		expect(mockCreateJob.mock.lastCall?.[0].request).toMatchObject(body);
	});

	it("answers 404 for a type no asset route serves", async () => {
		const { POST } = await assetRoute("voice");
		const res = await POST(makeRequest("/api/v1/voice", { prompt: "hi" }));
		expect(res.status).toBe(404);
		expect(mockCreateJob).not.toHaveBeenCalled();
	});

	describe("POST /api/v1/agent", () => {
		const turn = (pick: object = {}) =>
			import("@/app/api/v1/agent/route").then(({ POST }) =>
				POST(
					makeRequest("/api/v1/agent", {
						model: "Claude Opus 5",
						effort: "medium",
						...pick,
						projectId: PROJECT_ID,
						messages: [
							{
								id: "m1",
								role: "user",
								parts: [{ type: "text", text: "hi" }],
							},
						],
					}),
				),
			);

		it("returns 402 before the turn starts once the balance is spent", async () => {
			mockReadBalance.mockResolvedValue(-0.5);

			expect((await turn()).status).toBe(402);
		});

		it("books what the turn cost to its project, platform fee included", async () => {
			mockStreamAgentTurn.mockImplementation(
				async ({
					recordSpend,
				}: {
					recordSpend: (costUsd: number) => Promise<unknown>;
				}) => {
					await recordSpend(0.5);
					return new Response();
				},
			);

			await turn();

			expect(mockCreateJob).toHaveBeenCalledExactlyOnceWith(
				expect.objectContaining({
					userId: "user-1",
					projectId: PROJECT_ID,
					connectorType: "text",
				}),
			);
			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith("job-abc", {
				status: "completed",
				cost_usd: 0.625,
			});
		});

		it("returns 404 before the turn starts for a project the caller cannot see", async () => {
			mockOwnsProject.mockResolvedValue(false);

			expect((await turn()).status).toBe(404);
			expect(mockOwnsProject).toHaveBeenCalledExactlyOnceWith(PROJECT_ID);
			expect(mockStreamAgentTurn).not.toHaveBeenCalled();
		});

		it("books a turn's cost when its project is deleted mid-turn", async () => {
			let projectDeleted = false;
			mockCreateJob.mockImplementation(async () => {
				if (projectDeleted)
					throw new Error("insert violates foreign key constraint");
				return { id: "job-abc" };
			});
			mockStreamAgentTurn.mockImplementation(
				async ({
					recordSpend,
				}: {
					recordSpend: (costUsd: number) => Promise<unknown>;
				}) => {
					projectDeleted = true;
					await recordSpend(0.5);
					return new Response();
				},
			);

			await turn();

			expect(mockUpdateJob).toHaveBeenCalledExactlyOnceWith("job-abc", {
				status: "completed",
				cost_usd: 0.625,
			});
		});

		it.each([
			["the level picked", "high", "high"],
			["medium for a level the model doesn't take", "minimal", "medium"],
		] as const)("thinks at %s", async (_, effort, expected) => {
			mockStreamAgentTurn.mockResolvedValue(new Response());

			await turn({ effort });

			expect(mockStreamAgentTurn).toHaveBeenCalledWith(
				expect.objectContaining({
					model: "claude-opus-5",
					effort: expected,
				}),
			);
		});
	});

	describe("POST /api/v1/speech", () => {
		it("returns 400 when voiceId missing", async () => {
			const { POST } = await assetRoute("speech");
			const res = await POST(
				makeRequest("/api/v1/speech", { prompt: "hello" }),
			);
			expect(res.status).toBe(400);
			expect((await res.json()).error).toContain("voiceId");
		});
	});

	describe("GET /api/v1/speech/voices", () => {
		it("returns voices list", async () => {
			const { GET } = await import("@/app/api/v1/speech/voices/route");
			mockTTSSearch.mockResolvedValue([
				{ id: "v1", name: "Voice 1", language: "en" },
			]);

			const req = makeRequest(
				"/api/v1/speech/voices?query=english&model=Sonic%203.6",
				undefined,
				"GET",
			);
			const res = await GET(req);
			const json = await res.json();

			expect(res.status).toBe(200);
			expect(json.voices).toHaveLength(1);
			expect(json.voices[0].name).toBe("Voice 1");
		});

		// The search names its model like a generation does, so the route knows whose key to read.
		it("returns 400 without a model", async () => {
			const { GET } = await import("@/app/api/v1/speech/voices/route");

			const req = makeRequest("/api/v1/speech/voices", undefined, "GET");
			expect((await GET(req)).status).toBe(400);
			expect(mockTTSSearch).not.toHaveBeenCalled();
		});
	});

	describe("GET /api/v1/speech/voices/preview", () => {
		const { load } = spyBundleStore();

		it("hands back a hosted voice's preview and how long it plays", async () => {
			load.mockResolvedValue({
				id: "sol",
				type: "preview",
				provider: "voice",
				result: { audio: "audio" },
				metadata: { durationSec: 6 },
			});
			const { GET } = await import("@/app/api/v1/speech/voices/preview/route");

			const res = await GET(
				makeRequest(
					"/api/v1/speech/voices/preview?voiceId=v-sol&model=Sonic%203.6",
					undefined,
					"GET",
				),
			);

			expect(await res.json()).toEqual({
				preview: {
					url: "https://assets.test/assets/preview/voice/sol/audio",
					durationSec: 6,
				},
			});
		});
	});
});
