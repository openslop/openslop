import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const { upsert, single, select, supabase } = vi.hoisted(() => {
	const upsert = vi.fn();
	const select = vi.fn();
	return {
		upsert,
		select,
		single: vi.fn(),
		supabase: {
			from: () => ({ upsert, select }),
		} as unknown as SupabaseClient,
	};
});

vi.mock("@/lib/supabase/client", () => ({ createClient: () => supabase }));

import type { CommittedVersion } from "@/lib/generation/versions";
import {
	elementHistoryStorage,
	parseElementVersions,
	saveElementVersion,
} from "../element-history";

const row = (overrides: Record<string, unknown> = {}) => ({
	id: "11111111-1111-1111-1111-111111111111",
	element_id: "el-1",
	created_at: "2026-01-01T00:00:00.000Z",
	element_type: "image",
	inputs: {
		prompt: "a fox",
		attributes: { style: "ink" },
		reads: {},
		dependencies: {},
	},
	result: { durationSec: 0, imageUrl: "https://cdn/a.png" },
	pinned: false,
	...overrides,
});

describe("parseElementVersions", () => {
	it("reads rows into versions the queue can hydrate from", () => {
		expect(parseElementVersions([row()])).toEqual([
			{
				elementId: "el-1",
				createdAt: "2026-01-01T00:00:00.000Z",
				elementType: "image",
				inputs: {
					prompt: "a fox",
					attributes: { style: "ink" },
					reads: {},
					dependencies: {},
				},
				result: { durationSec: 0, imageUrl: "https://cdn/a.png" },
				pinned: false,
			},
		]);
	});

	it("keeps what a version cost across a reload", () => {
		const result = {
			durationSec: 0,
			imageUrl: "https://cdn/a.png",
			costUsd: 0.04,
		};
		const [version] = parseElementVersions([row({ result })]);
		expect(version?.result).toEqual(result);
	});

	it("throws on a row it cannot trust", () => {
		expect(() => parseElementVersions([row({ result: {} })])).toThrow();
		expect(() => parseElementVersions([row({ element_type: null })])).toThrow();
	});
});

const makeVersion = (
	overrides: Partial<CommittedVersion> = {},
): CommittedVersion => ({
	elementId: "el-1",
	elementType: "image",
	inputs: { prompt: "a fox", attributes: {}, reads: {}, dependencies: {} },
	result: { durationSec: 0, imageUrl: "https://cdn/a.png" },
	pinned: false,
	...overrides,
});

const savedRow = async (
	projectId: string,
	version: CommittedVersion,
): Promise<Record<string, unknown>> => {
	upsert.mockClear();
	await saveElementVersion(supabase, projectId, version);
	return upsert.mock.calls[0]?.[0] as Record<string, unknown>;
};

describe("saveElementVersion", () => {
	beforeEach(() => {
		upsert.mockReturnValue({ select: () => ({ single }) });
		single.mockResolvedValue({ data: row(), error: null });
	});

	it("gives a version the same row whatever the client has read back", async () => {
		const first = await savedRow("p1", makeVersion());
		const again = await savedRow("p1", makeVersion());

		expect(again.id).toBe(first.id);
		expect(String(first.id)).toMatch(
			/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/,
		);
	});

	it("gives a regeneration from unchanged inputs a row of its own", async () => {
		const first = await savedRow("p1", makeVersion());
		const regenerated = await savedRow(
			"p1",
			makeVersion({
				result: { durationSec: 0, imageUrl: "https://cdn/redone.png" },
			}),
		);

		expect(regenerated.id).not.toBe(first.id);
	});

	it("leaves the date to the row and hands back the row's", async () => {
		expect(await savedRow("p1", makeVersion())).not.toHaveProperty(
			"created_at",
		);
		expect(
			await saveElementVersion(supabase, "p1", makeVersion()),
		).toMatchObject({
			createdAt: "2026-01-01T00:00:00.000Z",
		});
	});

	it("gives an upload a row of its own", async () => {
		const generated = await savedRow("p1", makeVersion());
		const uploaded = await savedRow(
			"p1",
			makeVersion({
				result: {
					durationSec: 0,
					imageUrl: "https://cdn/a.png",
					uploaded: true,
				},
				pinned: true,
			}),
		);

		expect(uploaded.id).not.toBe(generated.id);
	});

	it("keeps a version on its row whether or not it is pinned", async () => {
		const generated = await savedRow("p1", makeVersion());
		const pinned = await savedRow("p1", makeVersion({ pinned: true }));

		expect(pinned.id).toBe(generated.id);
	});

	it("keeps projects apart when they share an element id", async () => {
		const mine = await savedRow("p1", makeVersion());
		const theirs = await savedRow("p2", makeVersion());

		expect(theirs.id).not.toBe(mine.id);
	});

	it("writes the element type the version was generated as", async () => {
		const saved = await savedRow("p1", makeVersion({ elementType: "video" }));
		expect(saved.element_type).toBe("video");
	});

	it("reads back the version it wrote", async () => {
		const version = makeVersion({
			inputs: {
				prompt: "a fox",
				attributes: { style: "ink" },
				reads: { "the aspect ratio": "16:9" },
				dependencies: { avatar: "avatar.png" },
			},
			pinned: true,
		});

		const saved = await savedRow("p1", version);

		expect(
			parseElementVersions([
				{ ...saved, created_at: "2026-01-01T00:00:00.000Z" },
			]),
		).toEqual([{ ...version, createdAt: "2026-01-01T00:00:00.000Z" }]);
	});

	it("throws when the write fails", async () => {
		single.mockResolvedValue({ data: null, error: new Error("denied") });
		await expect(
			saveElementVersion(supabase, "p1", makeVersion()),
		).rejects.toThrow("denied");
	});
});

describe("elementHistoryStorage", () => {
	type Row = Record<string, unknown>;

	const query = (rows: Row[]) => ({
		eq: (column: string, value: string) =>
			query(rows.filter((row) => row[column] === value)),
		not: (column: string, _operator: "is", value: null) =>
			query(rows.filter((row) => row[column] !== value)),
		order: async () => ({ data: rows, error: null }),
	});

	it("reads back an element's own versions, though others hold the same result", async () => {
		const table = new Map<unknown, Row>();
		upsert.mockImplementation((values: Row) => {
			const saved = { created_at: "2026-01-01T00:00:00.000Z", ...values };
			table.set(values.id, saved);
			return {
				select: () => ({ single: async () => ({ data: saved, error: null }) }),
			};
		});
		select.mockImplementation(() => query([...table.values()]));
		const storage = elementHistoryStorage("p1");
		const version = makeVersion();

		await storage.write(version);
		await storage.write(makeVersion({ elementId: "el-2" }));
		await elementHistoryStorage("p2").write(version);

		expect(await storage.read("el-1")).toEqual([
			{ ...version, createdAt: "2026-01-01T00:00:00.000Z" },
		]);
	});
});
