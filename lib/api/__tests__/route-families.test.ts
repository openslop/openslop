import { describe, expect, it, vi } from "vitest";
import { HOSTED } from "../route-families";

const rows: Record<string, unknown>[] = [];
vi.mock("@/lib/supabase/service", () => ({
	createServiceClient: () => ({
		from: () => ({
			insert: (row: Record<string, unknown>) => {
				rows.push(row);
				return {
					select: () => ({
						single: async () => ({ data: { id: "job-1" }, error: null }),
					}),
				};
			},
			update: (patch: Record<string, unknown>) => ({
				eq: async () => {
					Object.assign(rows[0] ?? {}, patch);
					return { error: null };
				},
			}),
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

		expect(rows).toEqual([
			expect.objectContaining({
				user_id: "user-1",
				project_id: PROJECT_ID,
				request: { provider: "openslop", model: "Claude Opus 5" },
				cost_usd: HOSTED.priceUsd(0.5),
			}),
		]);
	});
});
