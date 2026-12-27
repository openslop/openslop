import { beforeEach, describe, expect, it, vi } from "vitest";
import { uploadFile } from "../upload-file";
import { UPLOAD_PATHNAME } from "../upload-files";

const mockUpload = vi.fn();
vi.mock("@vercel/blob/client", () => ({
	upload: (...args: unknown[]) => mockUpload(...args),
}));

const store = vi.fn(async (_path: string, _token: string, _file: File) => ({
	error: null as Error | null,
}));
vi.mock("@/lib/supabase/client", () => ({
	createClient: () => ({
		storage: { from: () => ({ uploadToSignedUrl: store }) },
	}),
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
		await uploadFile("video", file);

		const [pathname, body, options] = mockUpload.mock.calls[0];
		expect(pathname).toMatch(UPLOAD_PATHNAME);
		expect(pathname).toMatch(/\/my_clip\.mp4$/);
		expect(body).toBe(file);
		expect(options).toEqual({
			access: "public",
			handleUploadUrl: "/api/upload/video",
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

describe("uploadFile in local mode", () => {
	beforeEach(() => {
		vi.stubEnv("NEXT_PUBLIC_OPENSLOP_LOCAL", "1");
		vi.stubEnv("NEXT_PUBLIC_LOCAL_BUCKET", "openslop");
		vi.stubEnv("NEXT_PUBLIC_BLOB_URL", "http://localhost:54321/openslop");
		vi.stubGlobal("fetch", async () => Response.json({ token: "token-1" }));
	});

	it("stores the file in local storage and returns where it is", async () => {
		store.mockResolvedValue({ error: null });

		const url = await uploadFile("video", file);

		const [pathname, token, stored] = store.mock.calls[0];
		expect(url).toBe(`http://localhost:54321/openslop/${pathname}`);
		expect(token).toBe("token-1");
		expect(stored).toBe(file);
		expect(mockUpload).not.toHaveBeenCalled();
	});

	it("fails when local storage refuses the file", async () => {
		store.mockResolvedValue({ error: new Error("bucket not found") });

		await expect(uploadFile("video", file)).rejects.toThrow("bucket not found");
	});
});
