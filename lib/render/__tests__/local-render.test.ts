import { describe, expect, it, vi } from "vitest";
import { localRender } from "../local-render";
import { LOCAL_RENDER_BUCKET, RenderRequest } from "../render-api";
import { layoutOf } from "./_layout";

vi.mock("@remotion/renderer", () => ({
	openBrowser: () => Promise.reject(new Error("Chrome could not start")),
}));

const request = RenderRequest.parse({
	inputProps: layoutOf([]),
	resolution: "1080p",
});

describe("localRender", () => {
	it("reports a render that fails as an error, with its reason", async () => {
		vi.stubEnv("REMOTION_SERVE_URL", "http://localhost:3000/remotion");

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
