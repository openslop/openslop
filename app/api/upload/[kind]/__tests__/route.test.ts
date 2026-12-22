import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UPLOAD_KINDS } from "@/lib/upload/upload-files";

const mockGetUser = vi.fn();
vi.mock("@/lib/api/auth", () => ({
	getUser: () => mockGetUser(),
}));

const mockHandleUpload = vi.fn();
vi.mock("@vercel/blob/client", () => ({
	handleUpload: (...args: unknown[]) => mockHandleUpload(...args),
}));

const { POST } = await import("@/app/api/upload/[kind]/route");

const tokenRequest = (pathname: string) => ({
	type: "blob.generate-client-token",
	payload: { pathname, clientPayload: null, multipart: false },
});

const post = (body: unknown, kind: string) =>
	POST(
		new NextRequest(new URL(`/api/upload/${kind}`, "http://localhost:3000"), {
			method: "POST",
			body: JSON.stringify(body),
		}),
		{ params: Promise.resolve({ kind }) },
	);

async function tokenOptions() {
	const [{ onBeforeGenerateToken }] = mockHandleUpload.mock.calls[0];
	return onBeforeGenerateToken();
}

beforeEach(() => {
	mockGetUser.mockResolvedValue({ id: "user-1" });
	mockHandleUpload.mockResolvedValue({
		type: "blob.generate-client-token",
		clientToken: "token-1",
	});
});

describe("POST /api/upload/:kind", () => {
	it("returns 404 for a kind it does not upload", async () => {
		const res = await post(
			tokenRequest("assets/upload/user/a1/doc.pdf"),
			"document",
		);

		expect(res.status).toBe(404);
		expect(mockHandleUpload).not.toHaveBeenCalled();
	});

	it("returns 401 when unauthenticated", async () => {
		mockGetUser.mockResolvedValue(null);

		const res = await post(
			tokenRequest("assets/upload/user/a1/photo.png"),
			"image",
		);

		expect(res.status).toBe(401);
		expect(mockHandleUpload).not.toHaveBeenCalled();
	});

	it("hands back a client token for a path under the upload folder", async () => {
		const res = await post(
			tokenRequest("assets/upload/user/a1/photo.png"),
			"image",
		);

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({
			type: "blob.generate-client-token",
			clientToken: "token-1",
		});
	});

	it.each([
		"assets/image/runware/a1/photo.png",
		"assets/upload/user/a1/../photo.png",
		"assets/upload/user/photo.png",
	])("returns 400 for the path %s", async (pathname) => {
		const res = await post(tokenRequest(pathname), "image");

		expect(res.status).toBe(400);
		expect(mockHandleUpload).not.toHaveBeenCalled();
	});

	it("returns 400 for a completion callback", async () => {
		const res = await post(
			{ type: "blob.upload-completed", payload: {} },
			"image",
		);

		expect(res.status).toBe(400);
	});

	it.each([
		["image", "assets/upload/user/a1/photo.png"],
		["video", "assets/upload/user/a1/clip.mp4"],
	] as const)(
		"limits the %s token to that kind's types and size",
		async (kind, pathname) => {
			await post(tokenRequest(pathname), kind);

			expect(await tokenOptions()).toEqual({
				allowedContentTypes: UPLOAD_KINDS[kind].contentTypes,
				maximumSizeInBytes: UPLOAD_KINDS[kind].maxBytes,
				addRandomSuffix: false,
			});
		},
	);
});
