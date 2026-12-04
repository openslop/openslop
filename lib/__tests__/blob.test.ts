import { beforeEach, describe, expect, it } from "vitest";
import { BLOB_BASE_URL, blobStore } from "../blob";

describe("blobStore.holds", () => {
	beforeEach(() => {
		blobStore.url = "https://blob.example.com";
	});

	it.each([
		"https://blob.example.com/assets/upload/user/abc/clip.mp4",
		`${BLOB_BASE_URL}/assets/video/mock/1/video.mp4`,
	])("holds a file in our store or the fixtures store: %s", (url) => {
		expect(blobStore.holds(url)).toBe(true);
	});

	it.each([
		"http://169.254.169.254/latest/meta-data",
		"https://blob.example.com.evil.com/assets/video/clip.mp4",
		"https://blob.example.com/other/clip.mp4",
		"https://blob.example.com/assets/../other/clip.mp4",
		"https://blob.example.com@evil.com/assets/clip.mp4",
		"not a url",
	])("refuses a url outside them: %s", (url) => {
		expect(blobStore.holds(url)).toBe(false);
	});

	it("holds a store with a path, as local mode serves it", () => {
		blobStore.url = "http://127.0.0.1:54321/storage/v1/object/public/assets";
		expect(
			blobStore.holds(
				"http://127.0.0.1:54321/storage/v1/object/public/assets/assets/a.png",
			),
		).toBe(true);
		expect(
			blobStore.holds("http://127.0.0.1:54321/storage/v1/object/other/a.png"),
		).toBe(false);
	});

	it("holds only the fixtures store with no store configured", () => {
		blobStore.url = "";
		expect(blobStore.holds("https://x.test/assets/a/b/c")).toBe(false);
		expect(blobStore.holds(`${BLOB_BASE_URL}/assets/a/b/c`)).toBe(true);
	});
});
