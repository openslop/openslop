import { describe, expect, it, vi } from "vitest";

const visible = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({
		from: () => ({
			select: () => ({
				eq: (column: string, value: string) => ({
					maybeSingle: async () => visible({ [column]: value }),
				}),
			}),
		}),
	}),
}));

const { ownsProject } = await import("../projects");

describe("ownsProject", () => {
	it("finds only the project it was asked about", async () => {
		visible.mockImplementation(({ id }: { id?: string }) => ({
			data: id === "p1" ? { id } : null,
			error: null,
		}));

		expect(await ownsProject("p1")).toBe(true);
		expect(await ownsProject("p2")).toBe(false);
	});

	it("throws when the lookup fails", async () => {
		visible.mockReturnValue({
			data: null,
			error: { message: "db down" },
		});

		await expect(ownsProject("p3")).rejects.toThrow(
			"Failed to load project: db down",
		);
	});
});
