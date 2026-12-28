import { describe, expect, it, vi } from "vitest";
import { priceUsd } from "@/lib/connectors/provider-catalog";
import { HOSTED } from "../route-families";
import { providerForPick } from "../route-families";

const jobs = vi.hoisted(() => ({
	createJob: vi.fn(async () => ({ id: "job-1" })),
	updateJob: vi.fn(async () => {}),
}));
vi.mock("../jobs", async (importOriginal) => ({
	...(await importOriginal<typeof import("../jobs")>()),
	...jobs,
}));

vi.mock("@/lib/supabase/service", () => ({
	createServiceClient: () => ({
		rpc: async (_fn: string, args: Record<string, string>) => ({
			data: `${args.p_provider} key of ${args.p_user_id}`,
			error: null,
		}),
	}),
}));

const PROJECT_ID = "00000000-0000-4000-8000-000000000000";

describe("HOSTED.openSpend", () => {
	it("books a hosted turn's cost, fee included, where the balance charges it", async () => {
		const recordSpend = await HOSTED.openSpend("user-1", {
			provider: "openslop",
			model: "Claude Opus 5",
			projectId: PROJECT_ID,
		});
		await recordSpend(0.5);

		expect(jobs.createJob).toHaveBeenCalledWith(
			expect.objectContaining({
				userId: "user-1",
				projectId: PROJECT_ID,
				request: { provider: "openslop", model: "Claude Opus 5" },
			}),
		);
		expect(jobs.updateJob).toHaveBeenCalledWith("job-1", {
			status: "completed",
			cost_usd: priceUsd("openslop", 0.5),
		});
	});
});

describe("providerForPick", () => {
	const keySentFor = async (provider: "openslop" | "runware") => {
		const vendor = vi.fn(async (_url: string, _init: RequestInit) =>
			Response.json({}),
		);
		vi.stubEnv("RUNWARE_API_KEY", "our own key");
		vi.stubGlobal("fetch", vendor);
		const picked = await providerForPick("user-1", "image", {
			provider,
			model: "Seedream 5 Lite",
		});
		await picked.validate();
		return vendor.mock.lastCall?.[1].body;
	};

	it("runs a BYOK pick on the key its user stored", async () => {
		expect(await keySentFor("runware")).toContain("runware key of user-1");
	});

	it("runs a hosted pick on our own key", async () => {
		expect(await keySentFor("openslop")).toContain("our own key");
	});
});
