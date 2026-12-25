import { describe, expect, it, vi } from "vitest";
import { deleteProject, saveProject } from "../api";
import { ProjectDataSchema } from "../store";

const update = vi.hoisted(() => vi.fn());
const remove = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({ from: () => ({ update, delete: remove }) }),
}));

const replies = (reply: { data: unknown; error: unknown }) =>
	update.mockReturnValue({
		eq: () => ({ select: () => ({ maybeSingle: async () => reply }) }),
	});

const deleteReplies = (reply: { data: unknown; error: unknown }) =>
	remove.mockReturnValue({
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

	it("writes the whole project onto its own row and no other", async () => {
		const rows: Record<string, unknown>[] = [{ id: "p1" }, { id: "p2" }];
		update.mockImplementation((values: object) => ({
			eq: (column: string, value: string) => {
				const matched = rows.filter((row) => row[column] === value);
				for (const row of matched) Object.assign(row, values);
				return {
					select: () => ({
						maybeSingle: async () => ({ data: matched[0], error: null }),
					}),
				};
			},
		}));

		await save();

		expect(rows).toEqual([
			{
				id: "p1",
				script: "",
				store: ProjectDataSchema.parse({}),
				generation: {},
				name: "Untitled",
				thumbnail_url: null,
			},
			{ id: "p2" },
		]);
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

describe("deleteProject", () => {
	it("resolves once the project's row is deleted", async () => {
		deleteReplies({ data: { id: "p1" }, error: null });

		await expect(deleteProject("p1")).resolves.toBeUndefined();
	});

	it("throws when the database refuses the delete", async () => {
		const refusal = { message: "new row violates row-level security policy" };
		deleteReplies({ data: null, error: refusal });

		await expect(deleteProject("p1")).rejects.toBe(refusal);
	});

	it("throws when the delete reaches no row, as after signing out elsewhere", async () => {
		deleteReplies({ data: null, error: null });

		await expect(deleteProject("p1")).rejects.toThrow(
			"The project was deleted or you were signed out",
		);
	});
});
