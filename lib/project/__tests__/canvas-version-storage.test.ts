import { beforeEach, describe, expect, it, vi } from "vitest";
import { failedOutcome } from "@/lib/generation/element-generation";
import { canvasVersionStorage } from "../canvas-version-storage";
import type { SavedProject } from "../saved-project";
import { ProjectDataSchema } from "../store";

const rows = vi.hoisted(() => new Map<string, Record<string, unknown>>());

vi.mock("@/lib/supabase/client", () => {
	const row = (id: string) => ({
		single: async () => ({ data: rows.get(id), error: null }),
	});
	return {
		createClient: () => ({
			from: () => ({
				insert: (values: Record<string, unknown>) => {
					rows.set("new", { id: "new", updated_at: "2026-01-02", ...values });
					return { select: () => row("new") };
				},
				update: (values: Record<string, unknown>) => ({
					eq: (_column: string, id: string) => {
						rows.set(id, { ...rows.get(id), ...values });
						return { select: () => row(id) };
					},
				}),
				select: () => ({ eq: (_column: string, id: string) => row(id) }),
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

	beforeEach(() => rows.clear());

	it("reads back the project a version was created from", async () => {
		const version = await storage.create(saved("first draft"));

		expect(version).toEqual({ id: "new", updatedAt: "2026-01-02" });
		expect(await storage.read("new")).toEqual(saved("first draft"));
		expect(rows.get("new")?.project_id).toBe("p1");
	});

	it("overwrites only the version it updates", async () => {
		rows.set("v1", { id: "v1", updated_at: "2026-01-01", ...saved("one") });
		rows.set("v2", { id: "v2", updated_at: "2026-01-01", ...saved("two") });

		await storage.update("v2", saved("two, edited"));

		expect(await storage.read("v1")).toEqual(saved("one"));
		expect(await storage.read("v2")).toEqual(saved("two, edited"));
	});
});
