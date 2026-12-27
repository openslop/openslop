import type { SupabaseClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { BLOB_BASE_URL } from "@/lib/blob";
import type { BridgeOutcome } from "../bridge";
import { handleMcp } from "../server";

const { runInOpenProject } = vi.hoisted(() => ({
	runInOpenProject:
		vi.fn<
			(
				supabase: unknown,
				userId: string,
				toolName: string,
				input: unknown,
			) => Promise<BridgeOutcome>
		>(),
}));
vi.mock("../run-in-open-project", () => ({ runInOpenProject }));
vi.mock("@/lib/providers/resized-image", () => ({
	resizedImage: async (_provider: string, url: URL) =>
		new URL(`${url.href}.webp`),
}));

const insert = vi.fn(() => ({
	select: () => ({
		single: async () => ({
			data: { id: "p1", name: "", thumbnail_url: null, updated_at: "" },
			error: null,
		}),
	}),
}));
vi.mock("@/lib/supabase/service", () => ({
	createServiceClient: () => ({ from: () => ({ insert }) }),
}));
const supabase = {} as SupabaseClient;

const rpc = async (method: string, params: object = {}) => {
	const response = await handleMcp(
		new Request("http://localhost:3000/api/mcp", {
			method: "POST",
			headers: {
				"content-type": "application/json",
				accept: "application/json, text/event-stream",
			},
			body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
		}),
		{ supabase, userId: "u1" },
	);
	return (await response.json()).result;
};

it("lists Sloppy's tools and new_slop with their input schemas", async () => {
	const { tools } = await rpc("tools/list");
	const names = tools.map(({ name }: { name: string }) => name);
	expect(names).toContain("read_title");
	expect(names).toContain("new_slop");
	expect(tools[0].inputSchema.type).toBe("object");
});

it("hands a call and its input to the tab, and returns its output as text", async () => {
	runInOpenProject.mockResolvedValueOnce({
		ok: true,
		output: { title: "Rain Cat" },
	});
	const result = await rpc("tools/call", {
		name: "set_title",
		arguments: { title: "Rain Cat" },
	});
	expect(runInOpenProject).toHaveBeenCalledWith(supabase, "u1", "set_title", {
		title: "Rain Cat",
	});
	expect(result).toEqual({
		content: [{ type: "text", text: '{"title":"Rain Cat"}' }],
	});
});

it("returns a string output as the text itself", async () => {
	const osml = '<scene id="s1">\n<speech name="Cat">Hi</speech>\n</scene>';
	runInOpenProject.mockResolvedValueOnce({ ok: true, output: osml });
	const result = await rpc("tools/call", {
		name: "read_script",
		arguments: {},
	});
	expect(result.content).toEqual([{ type: "text", text: osml }]);
});

it("shows the agent a result's images as readable copies", async () => {
	const url = `${BLOB_BASE_URL}/assets/image/test/cat.svg`;
	const fetchImage = vi.fn(
		async () => new Response(new Blob(["webp"], { type: "image/webp" })),
	);
	vi.stubGlobal("fetch", fetchImage);
	runInOpenProject.mockResolvedValueOnce({
		ok: true,
		output: { durationSec: 0, images: [{ url }], words: [] },
	});
	const result = await rpc("tools/call", {
		name: "view_result",
		arguments: { id: "e1" },
	});
	expect(fetchImage).toHaveBeenCalledWith(`${url}.webp`);
	expect(result.content).toEqual([
		{ type: "text", text: `image: ${url}` },
		{
			type: "image",
			data: Buffer.from("webp").toString("base64"),
			mimeType: "image/webp",
		},
	]);
});

it("never fetches an image outside our store", async () => {
	const url = "http://169.254.169.254/latest/meta-data";
	const fetchImage = vi.fn();
	vi.stubGlobal("fetch", fetchImage);
	runInOpenProject.mockResolvedValueOnce({
		ok: true,
		output: { durationSec: 0, images: [{ url }], words: [] },
	});
	const result = await rpc("tools/call", {
		name: "view_result",
		arguments: { id: "e1" },
	});
	expect(fetchImage).not.toHaveBeenCalled();
	expect(result.content).toEqual([
		{ type: "text", text: `image: ${url}` },
		{ type: "text", text: `not shown: ${url}` },
	]);
});

it("reports a failed call as a tool error", async () => {
	runInOpenProject.mockResolvedValueOnce({
		ok: false,
		errorText: "Open a project in OpenSlop, then retry.",
	});
	const result = await rpc("tools/call", { name: "read_title", arguments: {} });
	expect(result).toEqual({
		isError: true,
		content: [
			{ type: "text", text: "Open a project in OpenSlop, then retry." },
		],
	});
});

it("makes a new slop for the user without a project tab", async () => {
	const result = await rpc("tools/call", { name: "new_slop", arguments: {} });
	expect(runInOpenProject).not.toHaveBeenCalled();
	expect(insert).toHaveBeenCalledWith({ user_id: "u1" });
	expect(JSON.parse(result.content[0].text)).toEqual({
		url: "http://localhost:3000/projects/p1",
	});
});
