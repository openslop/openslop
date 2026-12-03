import { describe, expect, it, vi, beforeEach } from "vitest";
import { z } from "zod";
import { blobStore } from "@/lib/blob";
import { AssetBundle } from "../asset-bundle";
import type { BundleResponse } from "../asset-bundle";

describe("AssetBundle", () => {
	describe("buildUrl", () => {
		beforeEach(() => {
			blobStore.url = "https://blob.example.com";
		});

		it("constructs url from type, provider, and id", () => {
			const url = AssetBundle.buildUrl("image", "runware", "abc123");
			expect(url).toBe("https://blob.example.com/assets/image/runware/abc123");
		});

		it("handles an empty store url", () => {
			blobStore.url = "";
			const url = AssetBundle.buildUrl("video", "mock", "xyz");
			expect(url).toBe("/assets/video/mock/xyz");
		});
	});

	describe("resolve", () => {
		it("resolves relative path against bundle url", () => {
			const bundle = new AssetBundle(
				"https://blob.example.com/assets/image/runware/abc",
				{
					result: { image: "output.png" },
				},
			);
			expect(bundle.resolve("image")).toBe(
				"https://blob.example.com/assets/image/runware/abc/output.png",
			);
		});

		it("returns absolute urls as-is", () => {
			const bundle = new AssetBundle(
				"https://blob.example.com/assets/video/mock/xyz",
				{
					result: { video: "https://cdn.example.com/video.mp4" },
				},
			);
			expect(bundle.resolve("video")).toBe("https://cdn.example.com/video.mp4");
		});

		it("throws for unknown key", () => {
			const bundle = new AssetBundle("https://blob.example.com/x", {
				result: {},
			});
			expect(() => bundle.resolve("missing")).toThrow('No file "missing"');
		});
	});

	describe("fromResponse", () => {
		beforeEach(() => {
			blobStore.url = "https://blob.example.com";
		});

		it("creates bundle from a BundleResponse", () => {
			const response: BundleResponse = {
				id: "abc",
				type: "image",
				provider: "runware",
				result: { image: "output.png" },
			};
			const bundle = AssetBundle.fromResponse(response);
			expect(bundle.resolve("image")).toBe(
				"https://blob.example.com/assets/image/runware/abc/output.png",
			);
		});
	});

	describe("fetchJson", () => {
		const TimestampsSchema = z.array(
			z.object({ start: z.number(), end: z.number(), text: z.string() }),
		);
		const payload = [{ start: 0, end: 1, text: "hello" }];
		const bundle = new AssetBundle(
			"https://blob.example.com/assets/tts/cartesia/abc",
			{ result: { timestamps: "timestamps.json" } },
		);

		function stubFetch(response: Partial<Response>) {
			vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
		}

		it("fetches the resolved url and parses the body through the schema", async () => {
			stubFetch({ ok: true, json: () => Promise.resolve(payload) });

			const result = await bundle.fetchJson("timestamps", TimestampsSchema);
			expect(result).toEqual(payload);
			expect(fetch).toHaveBeenCalledWith(
				"https://blob.example.com/assets/tts/cartesia/abc/timestamps.json",
			);
		});

		it("rejects a body the schema does not accept", async () => {
			stubFetch({ ok: true, json: () => Promise.resolve({ words: payload }) });

			await expect(
				bundle.fetchJson("timestamps", TimestampsSchema),
			).rejects.toThrow(z.ZodError);
		});

		it("throws a descriptive error when the response is not ok", async () => {
			stubFetch({ ok: false, status: 404, statusText: "Not Found" });

			await expect(
				bundle.fetchJson("timestamps", TimestampsSchema),
			).rejects.toThrow(/timestamps.*404.*Not Found/);
		});
	});
});
