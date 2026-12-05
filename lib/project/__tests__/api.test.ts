import { describe, expect, it, vi } from "vitest";
import { saveProject } from "../api";
import { ProjectDataSchema } from "../store";

const update = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({ from: () => ({ update }) }),
}));

describe("saveProject", () => {
	it("throws when the database refuses the save", async () => {
		const refusal = { message: "new row violates row-level security policy" };
		update.mockReturnValue({ eq: async () => ({ error: refusal }) });

		await expect(
			saveProject("p1", {
				script: "",
				store: ProjectDataSchema.parse({}),
				generation: {},
				name: "Untitled",
				thumbnail_url: null,
			}),
		).rejects.toBe(refusal);
	});
});
