import { beforeEach, describe, expect, it, vi } from "vitest";
import { failedOutcome } from "@/lib/generation/element-generation";
import { canvasVersionStorage } from "../canvas-version-storage";
import type { SavedProject } from "../saved-project";
import { ProjectDataSchema } from "../store";

type Row = Record<string, unknown>;

const rows = vi.hoisted((): Row[] => []);

vi.mock("@/lib/supabase/client", () => {
	const where = (column: string, value: string) =>
		rows.filter((row) => row[column] === value);
	const first = ([row]: Row[]) => ({
		single: async () => ({ data: row, error: null }),
	});
	return {
		createClient: () => ({
			from: () => ({
				insert: (values: Row) => {
					rows.push({ id: "new", updated_at: "2026-01-02", ...values });
					return { select: () => first(where("id", "new")) };
				},
				update: (values: Row) => ({
					eq: (column: string, value: string) => {
						const matched = where(column, value);
						for (const row of matched) Object.assign(row, values);
						return { select: () => first(matched) };
					},
				}),
				select: () => ({
					eq: (column: string, value: string) => first(where(column, value)),
				}),
			}),
		}),
	};
});

const saved = (script: string): SavedProject => ({
	script,
	store: ProjectDataSchema.parse({}),
	generation: { "el-1": failedOutcome("refused") },
});

describe("canvasVersionStorage", () => {
	const storage = canvasVersionStorage("p1");

	beforeEach(() => {
		rows.length = 0;
	});

	it("reads back the project a version was created from", async () => {
		const version = await storage.create(saved("first draft"));

		expect(version).toEqual({ id: "new", updatedAt: "2026-01-02" });
		expect(await storage.read("new")).toEqual(saved("first draft"));
		expect(rows[0]?.project_id).toBe("p1");
	});

	it("overwrites only the version it updates", async () => {
		rows.push(
			{ id: "v1", updated_at: "2026-01-01", ...saved("one") },
			{ id: "v2", updated_at: "2026-01-01", ...saved("two") },
		);

		await storage.update("v2", saved("two, edited"));

		expect(await storage.read("v1")).toEqual(saved("one"));
		expect(await storage.read("v2")).toEqual(saved("two, edited"));
	});
});
