import { beforeEach, describe, expect, it, vi } from "vitest";
import { blobStore } from "@/lib/blob";
import { BundleStore, EmptyRemoteFileError } from "../bundle-store";

const localStorage = new Map<string, unknown>();
vi.mock("@/lib/supabase/service", () => ({
	createServiceClient: () => ({
		storage: {
			from: () => ({
				upload: async (pathname: string, body: unknown) => {
					localStorage.set(pathname, body);
					return { error: null };
				},
			}),
		},
	}),
}));

describe("upload", () => {
	const putMock = vi.fn();

	beforeEach(() => {
		blobStore.url = "https://blob.example.com";
		putMock.mockResolvedValue({ url: "https://blob/stored" });
		vi.doMock("@vercel/blob", () => ({
			put: (...args: unknown[]) => putMock(...args),
		}));
	});

	it("answers with the files it stored and their length, which a clip plays for", async () => {
		const response = await BundleStore.upload(
			"video",
			"runware",
			[
				{
					key: "video",
					filename: "output.mp4",
					data: "bytes",
					contentType: "video/mp4",
				},
			],
			{ durationSec: 6 },
		);

		expect(response).toEqual({
			id: expect.any(String),
			type: "video",
			provider: "runware",
			result: { video: "output.mp4" },
			metadata: { durationSec: 6 },
		});
	});

	it("never overwrites a stored file unless its bundle was named", async () => {
		await BundleStore.upload("image", "runware", [
			{
				key: "image",
				filename: "output.png",
				data: "bytes",
				contentType: "image/png",
			},
		]);

		expect(
			putMock.mock.calls.map(([, , options]) => options.allowOverwrite),
		).toEqual([false, false]);
	});

	it("stores a named bundle where its name says, overwriting a twin", async () => {
		await BundleStore.upload(
			"preview",
			"voice",
			[
				{
					key: "audio",
					filename: "preview.mp3",
					data: Buffer.from("bytes"),
					contentType: "audio/mpeg",
				},
			],
			{ durationSec: 6 },
			{ id: "abc123" },
		);

		expect(putMock).toHaveBeenCalledWith(
			"assets/preview/voice/abc123/preview.mp3",
			expect.anything(),
			expect.objectContaining({ allowOverwrite: true }),
		);
		expect(putMock).toHaveBeenCalledWith(
			"assets/preview/voice/abc123/manifest.json",
			expect.stringContaining('"durationSec":6'),
			expect.objectContaining({ allowOverwrite: true }),
		);
	});

	it("keeps a bundle in local storage in local mode", async () => {
		vi.stubEnv("NEXT_PUBLIC_OPENSLOP_LOCAL", "1");
		vi.stubEnv("NEXT_PUBLIC_LOCAL_BUCKET", "openslop");
		vi.stubEnv("NEXT_PUBLIC_BLOB_URL", "http://localhost:54321/openslop");

		await BundleStore.upload(
			"preview",
			"voice",
			[
				{
					key: "audio",
					filename: "preview.mp3",
					data: "bytes",
					contentType: "audio/mpeg",
				},
			],
			{},
			{ id: "abc123" },
		);

		expect(localStorage.get("assets/preview/voice/abc123/preview.mp3")).toBe(
			"bytes",
		);
		expect([...localStorage.keys()]).toContain(
			"assets/preview/voice/abc123/manifest.json",
		);
		expect(putMock).not.toHaveBeenCalled();
	});

	const remoteVideo = {
		key: "video",
		filename: "output.mp4",
		contentType: "video/mp4",
		url: "https://cdn.example.com/video.mp4",
	};

	it("re-hosts remote files by streaming them into our own blob", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(new Response("fake-video")),
		);

		const result = await BundleStore.upload("video", "runware", [remoteVideo]);

		expect(fetch).toHaveBeenCalledWith("https://cdn.example.com/video.mp4");
		expect(result.result.video).toBe("output.mp4");
		expect(putMock).toHaveBeenCalledWith(
			expect.stringMatching(/^assets\/video\/runware\/.+\/output\.mp4$/),
			expect.any(ReadableStream),
			expect.objectContaining({ contentType: "video/mp4", multipart: true }),
		);
		const [[, body]] = putMock.mock.calls;
		await expect(new Response(body).text()).resolves.toBe("fake-video");
	});

	it("names the file and provider when a remote file comes back with no bytes", async () => {
		vi.stubGlobal(
			"fetch",
			vi
				.fn()
				.mockResolvedValue(
					new Response("", { headers: { "content-length": "0" } }),
				),
		);

		await expect(
			BundleStore.upload("video", "runware", [remoteVideo]),
		).rejects.toThrow('Empty file for "video" from runware');
		expect(putMock).not.toHaveBeenCalled();
	});

	it("knows a remote file is empty even when its host sends no length", async () => {
		vi.stubGlobal(
			"fetch",
			vi
				.fn()
				.mockResolvedValue(
					new Response(new ReadableStream({ start: (c) => c.close() })),
				),
		);

		await expect(
			BundleStore.upload("video", "runware", [remoteVideo]),
		).rejects.toBeInstanceOf(EmptyRemoteFileError);
		expect(putMock).not.toHaveBeenCalled();
	});

	it("throws when a remote file's source url is already dead", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue({
				ok: false,
				status: 404,
				statusText: "Not Found",
				body: null,
			}),
		);

		await expect(
			BundleStore.upload("video", "runware", [remoteVideo]),
		).rejects.toThrow(/video.*404.*Not Found/);
	});
});

describe("load", () => {
	beforeEach(() => {
		blobStore.url = "https://blob.example.com";
	});

	it("reads a stored bundle back by name", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(
				new Response(
					JSON.stringify({
						result: { audio: "preview.mp3" },
						metadata: { durationSec: 6 },
					}),
					{ status: 200 },
				),
			),
		);

		const response = await BundleStore.load("preview", "voice", "abc123");

		expect(fetch).toHaveBeenCalledWith(
			"https://blob.example.com/assets/preview/voice/abc123/manifest.json",
		);
		expect(response).toEqual({
			id: "abc123",
			type: "preview",
			provider: "voice",
			result: { audio: "preview.mp3" },
			metadata: { durationSec: 6 },
		});
	});

	it("finds nothing under a name never stored", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(new Response(null, { status: 404 })),
		);

		await expect(
			BundleStore.load("preview", "voice", "missing"),
		).resolves.toBeNull();
	});

	it("finds nothing in local storage, which answers 400 for a missing object", async () => {
		vi.stubEnv("NEXT_PUBLIC_OPENSLOP_LOCAL", "1");
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue(new Response(null, { status: 400 })),
		);

		await expect(
			BundleStore.load("preview", "voice", "missing"),
		).resolves.toBeNull();
	});

	it("fails loudly when the store itself misbehaves", async () => {
		vi.stubGlobal(
			"fetch",
			vi
				.fn()
				.mockResolvedValue(
					new Response(null, { status: 500, statusText: "Boom" }),
				),
		);

		await expect(
			BundleStore.load("preview", "voice", "abc123"),
		).rejects.toThrow("500 Boom");
	});
});
