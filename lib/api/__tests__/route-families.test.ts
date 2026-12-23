import { describe, expect, it, vi } from "vitest";
import { withPlatformFee } from "@/lib/connectors/provider-catalog";
import { HOSTED } from "../route-families";

const jobs = vi.hoisted(() => ({
	createJob: vi.fn(async () => ({ id: "job-1" })),
	updateJob: vi.fn(async () => {}),
}));
vi.mock("../jobs", async (importOriginal) => ({
	...(await importOriginal<typeof import("../jobs")>()),
	...jobs,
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
			cost_usd: withPlatformFee(0.5),
		});
	});
});
