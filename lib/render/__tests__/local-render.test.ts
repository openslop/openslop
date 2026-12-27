import { writeFile } from "node:fs/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { localRender } from "../local-render";
import { LOCAL_RENDER_BUCKET, RenderRequest } from "../render-api";
import { layoutOf } from "./_layout";

const openBrowser = vi.hoisted(() => vi.fn());

/** Stands in for Chrome with a file of one byte per pixel of the video's width. */
vi.mock("@remotion/renderer", () => ({
	openBrowser,
	selectComposition: async ({
		inputProps,
	}: {
		inputProps: { width: number };
	}) => inputProps,
	renderMedia: ({
		composition,
		scale,
		outputLocation,
	}: {
		composition: { width: number };
		scale: number;
		outputLocation: string;
	}) => writeFile(outputLocation, Buffer.alloc(composition.width * scale)),
}));

const request = RenderRequest.parse({
	inputProps: layoutOf([]),
	resolution: "1080p",
});

beforeEach(() => {
	vi.stubEnv("REMOTION_SERVE_URL", "http://localhost:3000/remotion");
	openBrowser.mockResolvedValue({ close: async () => {} });
});

describe("localRender", () => {
	it("ends with the stored video to download, at the chosen resolution", async () => {
		vi.stubEnv("NEXT_PUBLIC_LOCAL_BUCKET", "assets");
		vi.stubEnv("NEXT_PUBLIC_BLOB_URL", "http://localhost:54321/assets");
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
		vi.stubEnv("SUPABASE_SECRET_KEY", "secret");
		vi.stubGlobal("fetch", async () => Response.json({ Id: "1", Key: "k" }));

		const handle = await localRender.start({ ...request, resolution: "4K" });

		await vi.waitFor(async () =>
			expect(await localRender.progress(handle)).toEqual({
				type: "done",
				url: `http://localhost:54321/assets/renders/${handle.renderId}/video.mp4?download=video.mp4`,
				size: 3840,
			}),
		);
	});

	it("reports a render that fails as an error, with its reason", async () => {
		openBrowser.mockRejectedValue(new Error("Chrome could not start"));

		const handle = await localRender.start(request);

		await vi.waitFor(async () =>
			expect(await localRender.progress(handle)).toEqual({
				type: "error",
				message: "Chrome could not start",
			}),
		);
	});

	it("reports a render it never started as an error", async () => {
		expect(
			await localRender.progress({
				renderId: "unknown",
				bucketName: LOCAL_RENDER_BUCKET,
			}),
		).toEqual({ type: "error", message: "Unknown render" });
	});
});
