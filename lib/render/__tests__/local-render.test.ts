import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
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
		onProgress,
	}: {
		composition: { width: number };
		scale: number;
		outputLocation: string;
		onProgress: (update: { progress: number }) => void;
	}) => {
		onProgress({ progress: 0.5 });
		return writeFile(outputLocation, Buffer.alloc(composition.width * scale));
	},
}));

const request = RenderRequest.parse({
	inputProps: layoutOf([]),
	resolution: "1080p",
});

beforeEach(() => {
	vi.stubEnv("REMOTION_SERVE_URL", "http://localhost:3000/remotion");
	vi.stubEnv("NEXT_PUBLIC_LOCAL_BUCKET", "assets");
	vi.stubEnv("NEXT_PUBLIC_BLOB_URL", "http://localhost:54321/assets");
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
	vi.stubEnv("SUPABASE_SECRET_KEY", "secret");
	openBrowser.mockResolvedValue({ close: async () => {} });
});

describe("localRender", () => {
	it("ends with the stored video to download, at the chosen resolution", async () => {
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

	it("reports how far along a render is", async () => {
		const upload = Promise.withResolvers<Response>();
		vi.stubGlobal("fetch", () => upload.promise);

		const handle = await localRender.start(request);

		await vi.waitFor(async () =>
			expect(await localRender.progress(handle)).toEqual({
				type: "progress",
				progress: 0.5,
			}),
		);

		upload.resolve(Response.json({ Id: "1", Key: "k" }));
		await vi.waitFor(async () =>
			expect(await localRender.progress(handle)).toMatchObject({
				type: "done",
			}),
		);
	});

	it("leaves no browser or temporary video behind when it fails to store one", async () => {
		const folder = await mkdtemp(path.join(tmpdir(), "render-"));
		vi.stubEnv("TMPDIR", folder);
		const close = vi.fn(async () => {});
		openBrowser.mockResolvedValue({ close });
		vi.stubGlobal("fetch", async () => Response.json({}, { status: 500 }));

		const handle = await localRender.start(request);

		await vi.waitFor(async () =>
			expect(await localRender.progress(handle)).toMatchObject({
				type: "error",
			}),
		);
		expect(close).toHaveBeenCalledOnce();
		expect(await readdir(folder)).toEqual([]);
		await rm(folder, { recursive: true });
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
