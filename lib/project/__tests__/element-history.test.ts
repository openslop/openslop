import { beforeEach, describe, expect, it, vi } from "vitest";

const { upsert, single } = vi.hoisted(() => ({
	upsert: vi.fn(),
	single: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({ from: () => ({ upsert }) }),
}));

import type { CommittedVersion } from "@/lib/generation/versions";
import { parseElementVersions, saveElementVersion } from "../element-history";

const row = (overrides: Record<string, unknown> = {}) => ({
	id: "11111111-1111-1111-1111-111111111111",
	element_id: "el-1",
	created_at: "2026-01-01T00:00:00.000Z",
	connector_type: "image",
	element_type: "image",
	inputs: {
		prompt: "a fox",
		attributes: { style: "ink" },
		reads: {},
		dependencies: {},
	},
	result: { durationSec: 0, imageUrl: "https://cdn/a.png" },
	error: null,
	pinned: false,
	...overrides,
});

describe("parseElementVersions", () => {
	it("reads rows into versions the queue can hydrate from", () => {
		expect(parseElementVersions([row()])).toEqual([
			{
				state: "ready",
				id: "11111111-1111-1111-1111-111111111111",
				elementId: "el-1",
				createdAt: "2026-01-01T00:00:00.000Z",
				connectorType: "image",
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
		expect(parseElementVersions([row({ result })])).toEqual([
			expect.objectContaining({ result }),
		]);
	});

	it("reads a row with an error as a failed version", () => {
		const failed = row({ result: null, error: "Out of credits" });

		expect(parseElementVersions([failed])).toEqual([
			expect.objectContaining({ state: "failed", error: "Out of credits" }),
		]);
	});

	it("throws on a row it cannot trust", () => {
		expect(() =>
			parseElementVersions([row({ connector_type: "gif" })]),
		).toThrow();
		expect(() => parseElementVersions([row({ result: {} })])).toThrow();
		expect(() => parseElementVersions([row({ element_type: null })])).toThrow();
	});
});

type ReadyCommittedVersion = Extract<CommittedVersion, { state: "ready" }>;

const makeVersion = (
	overrides: Partial<ReadyCommittedVersion> = {},
): ReadyCommittedVersion => ({
	state: "ready",
	id: "22222222-2222-2222-2222-222222222222",
	elementId: "el-1",
	elementType: "image",
	connectorType: "image",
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
	await saveElementVersion(projectId, version);
	return upsert.mock.calls[0]?.[0] as Record<string, unknown>;
};

describe("saveElementVersion", () => {
	beforeEach(() => {
		upsert.mockReturnValue({ select: () => ({ single }) });
		single.mockResolvedValue({ data: row(), error: null });
	});

	it("saves a version on the row its id names", async () => {
		const version = makeVersion();

		expect(await savedRow("p1", version)).toMatchObject({
			id: version.id,
			result: version.result,
			error: null,
		});
	});

	it("saves a failed version with its error and no result", async () => {
		const failed: CommittedVersion = {
			state: "failed",
			id: "33333333-3333-3333-3333-333333333333",
			elementId: "el-1",
			elementType: "image",
			connectorType: "image",
			inputs: { prompt: "a fox", attributes: {}, reads: {}, dependencies: {} },
			error: "Out of credits",
		};

		expect(await savedRow("p1", failed)).toMatchObject({
			result: null,
			error: "Out of credits",
			pinned: false,
		});
	});

	it("leaves the date to the row and hands back the row's", async () => {
		expect(await savedRow("p1", makeVersion())).not.toHaveProperty(
			"created_at",
		);
		expect(await saveElementVersion("p1", makeVersion())).toMatchObject({
			createdAt: "2026-01-01T00:00:00.000Z",
		});
	});

	it("writes the element type the version was generated as", async () => {
		const saved = await savedRow("p1", makeVersion({ elementType: "video" }));
		expect(saved.element_type).toBe("video");
	});

	it("throws when the write fails", async () => {
		single.mockResolvedValue({ data: null, error: new Error("denied") });
		await expect(saveElementVersion("p1", makeVersion())).rejects.toThrow(
			"denied",
		);
	});
});
