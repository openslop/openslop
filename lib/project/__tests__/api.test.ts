import { AuthSessionMissingError } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createProject, deleteProject, saveProject } from "../api";
import { fakeDocument } from "./_document";

const insert = vi.hoisted(() => vi.fn());
const update = vi.hoisted(() => vi.fn());
const remove = vi.hoisted(() => vi.fn());
const getUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		auth: { getUser },
		from: () => ({ insert, update, delete: remove }),
	}),
}));

/** What the database answers a save or a delete. */
function replies(reply: { data: unknown; error: unknown }) {
	const query = {
		eq: () => ({ select: () => ({ maybeSingle: async () => reply }) }),
	};
	update.mockReturnValue(query);
	remove.mockReturnValue(query);
}

const project = fakeDocument("").read();

const save = () => saveProject("p1", project);

describe("createProject", () => {
	it("gives the signed-in user a new project of their own", async () => {
		const created = {
			id: "p1",
			name: "Untitled",
			thumbnail_url: null,
			updated_at: "2026-01-01",
		};
		const rows: object[] = [];
		insert.mockImplementation((values: object) => {
			rows.push(values);
			return {
				select: () => ({
					single: async () => ({ data: created, error: null }),
				}),
			};
		});
		getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });

		expect(await createProject()).toEqual(created);
		expect(rows).toEqual([{ user_id: "u1" }]);
	});

	it("says why the user could not be read, as when offline", async () => {
		const offline = new Error("Failed to fetch");
		getUser.mockResolvedValue({ data: { user: null }, error: offline });

		await expect(createProject()).rejects.toBe(offline);
	});

	it("explains a missing session in its own words, as after signing out elsewhere", async () => {
		const signedOut = new AuthSessionMissingError();
		getUser.mockResolvedValue({ data: { user: null }, error: signedOut });

		await expect(createProject()).rejects.not.toThrow(signedOut.message);
	});
});

describe("saveProject", () => {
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

		expect(rows).toEqual([{ id: "p1", ...project }, { id: "p2" }]);
	});
});

describe("deleteProject", () => {
	it("deletes the project's own row and no other", async () => {
		let rows: Record<string, string>[] = [{ id: "p1" }, { id: "p2" }];
		remove.mockReturnValue({
			eq: (column: string, value: string) => {
				const matched = rows.find((row) => row[column] === value);
				rows = rows.filter((row) => row !== matched);
				return {
					select: () => ({
						maybeSingle: async () => ({ data: matched, error: null }),
					}),
				};
			},
		});

		await deleteProject("p1");

		expect(rows).toEqual([{ id: "p2" }]);
	});
});

describe.each([
	["saveProject", save],
	["deleteProject", () => deleteProject("p1")],
])("%s", (_name, write) => {
	it("throws when the database refuses", async () => {
		const refusal = { message: "new row violates row-level security policy" };
		replies({ data: null, error: refusal });

		await expect(write()).rejects.toBe(refusal);
	});

	it("throws when it reaches no row, as after signing out elsewhere", async () => {
		replies({ data: null, error: null });

		await expect(write()).rejects.toThrow(
			"The project was deleted or you were signed out",
		);
	});
});
