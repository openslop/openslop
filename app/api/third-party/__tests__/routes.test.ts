import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { AgentTurnRequest } from "@/lib/api/agent-turn";
import { byokProviderFor } from "@/lib/api/providers/byok";
import { spyBundleStore } from "@/lib/providers/__tests__/_bundle-store";
import { wav } from "@/lib/providers/__tests__/_wav";

const mockCreateJob = vi.fn();
const mockEnqueueJob = vi.fn();
vi.mock("@/lib/api/jobs", () => ({
	createJob: (...args: unknown[]) => mockCreateJob(...args),
}));
vi.mock("@/lib/api/job-queue", () => ({
	enqueueJob: (...args: unknown[]) => mockEnqueueJob(...args),
}));

const mockGetUser = vi.fn();
vi.mock("@/lib/api/auth", () => ({ getUser: () => mockGetUser() }));

vi.mock("@/lib/api/providers/byok", () => ({ byokProviderFor: vi.fn() }));

vi.mock("@/lib/api/projects", () => ({ ownsProject: async () => true }));
vi.mock("@/lib/api/conversations", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/api/conversations")>()),
	openConversation: async () => true,
}));
vi.mock("@/lib/api/agent-turn", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/api/agent-turn")>()),
	streamAgentTurn: async ({ llm, recordSpend }: AgentTurnRequest) => {
		await recordSpend(0.5);
		return Response.json(llm);
	},
}));

const post = async (body: Record<string, unknown>) => {
	const { POST } = await import("@/app/api/third-party/[type]/route");
	return POST(
		new NextRequest(new URL("http://localhost:3000/api/third-party/image"), {
			method: "POST",
			body: JSON.stringify(body),
		}),
		{ params: Promise.resolve({ type: "image" }) },
	);
};

describe("POST /api/third-party/image", () => {
	beforeEach(() => {
		mockGetUser.mockResolvedValue({ id: "user-1", app_metadata: {} });
		mockCreateJob.mockResolvedValue({ id: "job-abc" });
	});

	const BYOK_BODY = {
		prompt: "cat",
		provider: "runware",
		model: "Seedream 5 Lite",
	};

	// The key is read once, by the worker, when the job runs; the route only
	// records whose key that will be.
	it("queues the job with the provider and model the caller named", async () => {
		await post(BYOK_BODY);

		expect(mockCreateJob).toHaveBeenCalledWith(
			expect.objectContaining({
				userId: "user-1",
				connectorType: "image",
				request: expect.objectContaining({
					provider: "runware",
					model: "Seedream 5 Lite",
				}),
			}),
		);
		expect(mockEnqueueJob).toHaveBeenCalledWith("job-abc");
	});

	it("refuses a model OpenSlop hosts, which has its own route", async () => {
		const res = await post({
			prompt: "cat",
			provider: "openslop",
			model: "Seedream 5 Lite",
		});

		expect(res.status).toBe(400);
		expect(mockCreateJob).not.toHaveBeenCalled();
	});

	it("refuses a model without the provider that serves it", async () => {
		const res = await post({ prompt: "cat", model: "Seedream 5 Lite" });

		expect(res.status).toBe(400);
		expect(mockCreateJob).not.toHaveBeenCalled();
	});
});

describe("POST /api/third-party/agent", () => {
	it("runs a chat turn on the user's own key and books no spend", async () => {
		mockGetUser.mockResolvedValue({ id: "user-1" });
		vi.mocked(byokProviderFor).mockImplementation(
			async (userId, provider, type) =>
				({ runsOn: `${userId}'s ${provider} ${type} key` }) as never,
		);
		const { POST } = await import("@/app/api/third-party/agent/route");

		const res = await POST(
			new NextRequest("http://localhost:3000/api/third-party/agent", {
				method: "POST",
				body: JSON.stringify({
					provider: "anthropic",
					model: "Claude Opus 5",
					effort: "medium",
					projectId: "00000000-0000-4000-8000-000000000000",
					conversationId: "00000000-0000-4000-8000-000000000001",
					messages: [
						{ id: "m1", role: "user", parts: [{ type: "text", text: "hi" }] },
					],
				}),
			}),
		);

		expect(await res.json()).toEqual({
			runsOn: "user-1's anthropic text key",
		});
		expect(mockCreateJob).not.toHaveBeenCalled();
	});
});

describe("GET /api/third-party/speech/voices", () => {
	it("searches the voices the user's own key reaches", async () => {
		mockGetUser.mockResolvedValue({ id: "user-1" });
		vi.mocked(byokProviderFor).mockImplementation(
			async (userId, provider, type) =>
				({
					search: async ({ gender }: { gender?: string }) => [
						{
							id: "v1",
							name: `${userId}'s ${provider} ${type} voice`,
							gender,
							description: "Warm",
						},
					],
				}) as never,
		);
		const { GET } = await import("@/app/api/third-party/speech/voices/route");

		const res = await GET(
			new NextRequest(
				"http://localhost:3000/api/third-party/speech/voices?provider=cartesia&model=Sonic%203.6&gender=feminine",
			),
		);

		expect(await res.json()).toEqual({
			voices: [
				{
					id: "v1",
					name: "user-1's cartesia speech voice",
					gender: "feminine",
					description: "Warm",
				},
			],
		});
	});
});

describe("GET /api/third-party/speech/voices/preview", () => {
	spyBundleStore();

	it("fetches a voice's preview with the user's own key", async () => {
		mockGetUser.mockResolvedValue({ id: "user-1" });
		vi.mocked(byokProviderFor).mockResolvedValue({
			getVoice: async (id: string) => ({
				id,
				name: "Sol",
				description: "Warm",
				previewUrl: "https://vendor/sol.wav",
			}),
			fetchVoicePreview: async () => new Response(wav(5)),
		} as never);
		const { GET } =
			await import("@/app/api/third-party/speech/voices/preview/route");

		const res = await GET(
			new NextRequest(
				"http://localhost:3000/api/third-party/speech/voices/preview?provider=cartesia&model=Sonic%203.6&voiceId=v-sol",
			),
		);

		expect(await res.json()).toEqual({
			preview: {
				url: expect.stringMatching(/^https:\/\/assets\.test\//),
				durationSec: 5,
			},
		});
		expect(byokProviderFor).toHaveBeenCalledWith(
			"user-1",
			"cartesia",
			"speech",
		);
	});
});
