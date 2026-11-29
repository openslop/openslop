import { beforeEach, describe, expect, it, vi } from "vitest";
import { uploadFile } from "../upload-file";
import { UPLOAD_PATHNAME } from "../upload-files";

const mockUpload = vi.fn();
vi.mock("@vercel/blob/client", () => ({
	upload: (...args: unknown[]) => mockUpload(...args),
}));

const file = new File(["x"], "my clip.mp4", { type: "video/mp4" });

describe("uploadFile", () => {
	beforeEach(() => {
		mockUpload.mockResolvedValue({ url: "https://blob/x.mp4" });
	});

	it("returns the url of the uploaded blob", async () => {
		await expect(uploadFile("video", file)).resolves.toBe("https://blob/x.mp4");
	});

	it("uploads straight to the store through the route for its kind", async () => {
		vi.stubEnv("NEXT_DEPLOYMENT_ID", "dpl-1");
		await uploadFile("video", file);

		const [pathname, body, options] = mockUpload.mock.calls[0];
		expect(pathname).toMatch(UPLOAD_PATHNAME);
		expect(pathname).toMatch(/\/my_clip\.mp4$/);
		expect(body).toBe(file);
		expect(options).toEqual({
			access: "public",
			handleUploadUrl: "/api/upload/video",
			headers: { "x-deployment-id": "dpl-1" },
			contentType: "video/mp4",
			multipart: false,
		});
	});

	it("uploads a large file in parts", async () => {
		const large = new File(["x"], "long.mp4", { type: "video/mp4" });
		Object.defineProperty(large, "size", { value: 200 * 1024 * 1024 });

		await uploadFile("video", large);

		expect(mockUpload.mock.calls[0][2]).toMatchObject({ multipart: true });
	});

	it("propagates upload failures", async () => {
		mockUpload.mockRejectedValue(new Error("Vercel Blob: too large"));

		await expect(uploadFile("video", file)).rejects.toThrow(
			"Vercel Blob: too large",
		);
	});
});
