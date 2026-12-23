import { describe, expect, it, vi } from "vitest";
import { saveProject } from "../api";
import { ProjectDataSchema } from "../store";

const update = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({ from: () => ({ update }) }),
}));

const replies = (reply: { data: unknown; error: unknown }) =>
	update.mockReturnValue({
		eq: () => ({ select: () => ({ maybeSingle: async () => reply }) }),
	});

const save = () =>
	saveProject("p1", {
		script: "",
		store: ProjectDataSchema.parse({}),
		generation: {},
		name: "Untitled",
		thumbnail_url: null,
	});

describe("saveProject", () => {
	it("resolves once the project's row takes the write", async () => {
		replies({ data: { id: "p1" }, error: null });

		await expect(save()).resolves.toBeUndefined();
	});

	it("throws when the database refuses the save", async () => {
		const refusal = { message: "new row violates row-level security policy" };
		replies({ data: null, error: refusal });

		await expect(save()).rejects.toBe(refusal);
	});

	it("throws when the write reaches no row, as after signing out elsewhere", async () => {
		replies({ data: null, error: null });

		await expect(save()).rejects.toThrow(
			"The project was deleted or you were signed out",
		);
	});
});
