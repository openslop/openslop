import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { z, ZodError } from "zod";
import {
	ApiError,
	apiFetch,
	apiJson,
	onOtherDeployment,
	UnreachableError,
} from "../http";

describe("apiFetch", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
	});

	it("types a fetch that never reached the server", async () => {
		fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

		await expect(apiFetch("/api/render")).rejects.toBeInstanceOf(
			UnreachableError,
		);
	});

	it("leaves an abort as-is", async () => {
		const abort = new DOMException("aborted", "AbortError");
		fetchMock.mockRejectedValue(abort);

		await expect(apiFetch("/api/render")).rejects.toBe(abort);
	});

	it("pins the request to the deployment that built the page", async () => {
		vi.stubEnv("NEXT_DEPLOYMENT_ID", "dpl-1");
		fetchMock.mockResolvedValue(new Response());

		await apiFetch("/api/render");

		const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
		expect(new Headers(init.headers).get("x-deployment-id")).toBe("dpl-1");
	});

	it("announces a response from another deployment", async () => {
		vi.stubEnv("NEXT_DEPLOYMENT_ID", "dpl-1");
		const heard = vi.fn();
		onTestFinished(onOtherDeployment(heard));
		const servedBy = (id: string) =>
			fetchMock.mockResolvedValueOnce(
				new Response(null, { headers: { "x-deployment-id": id } }),
			);

		servedBy("dpl-1");
		await apiFetch("/api/render");
		expect(heard).not.toHaveBeenCalled();

		servedBy("dpl-2");
		await apiFetch("/api/render");
		expect(heard).toHaveBeenCalledOnce();
	});

	it("JSON-encodes plain object bodies", async () => {
		fetchMock.mockResolvedValue({ ok: true });

		await apiFetch("/api/render", { method: "POST", body: { scale: 2 } });

		expect(fetchMock).toHaveBeenCalledWith("/api/render", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ scale: 2 }),
		});
	});

	it("passes FormData through so the browser sets the boundary", async () => {
		fetchMock.mockResolvedValue({ ok: true });
		const body = new FormData();

		await apiFetch("/api/upload/image", { method: "POST", body });

		expect(fetchMock).toHaveBeenCalledWith("/api/upload/image", {
			method: "POST",
			body,
		});
	});

	it("throws the route's error message", async () => {
		fetchMock.mockResolvedValue({
			ok: false,
			status: 400,
			statusText: "Bad Request",
			headers: new Headers(),
			json: () => Promise.resolve({ error: "File must be under 10 MB" }),
		});

		await expect(apiFetch("/api/upload/image")).rejects.toThrow(
			"File must be under 10 MB",
		);
	});

	it("tells a refused request from a failed one by its status", async () => {
		fetchMock.mockResolvedValue(
			Response.json({ error: "Not found" }, { status: 404 }),
		);

		await expect(apiFetch("/api/jobs/job-1")).rejects.toMatchObject({
			status: 404,
		});
	});

	it("carries the platform request id on the thrown error", async () => {
		fetchMock.mockResolvedValue({
			ok: false,
			status: 500,
			statusText: "Internal Server Error",
			headers: new Headers({ "x-vercel-id": "iad1::abc-123" }),
			json: () => Promise.resolve({ error: "render failed" }),
		});

		await expect(apiFetch("/api/render")).rejects.toEqual(
			expect.objectContaining({ requestId: "iad1::abc-123" }),
		);
		await expect(apiFetch("/api/render")).rejects.toBeInstanceOf(ApiError);
	});

	it.each([
		[
			"not JSON",
			500,
			"Internal Server Error",
			() => Promise.reject(new Error()),
		],
		["has no error field", 403, "Forbidden", () => Promise.resolve({ m: 1 })],
		["is a primitive", 502, "Bad Gateway", () => Promise.resolve("upstream")],
	])(
		"falls back to the status line when the body %s",
		async (_, status, statusText, json) => {
			fetchMock.mockResolvedValue({
				ok: false,
				status,
				statusText,
				headers: new Headers(),
				json,
			});

			await expect(apiFetch("/api/render")).rejects.toThrow(
				`${status} ${statusText}`,
			);
		},
	);

	it("hands the abort signal to fetch", async () => {
		fetchMock.mockResolvedValue({ ok: true });
		const { signal } = new AbortController();

		await apiFetch("/api/jobs/job-1", { signal });

		expect(fetchMock).toHaveBeenCalledWith(
			"/api/jobs/job-1",
			expect.objectContaining({ method: "GET", signal }),
		);
	});
});

describe("apiJson", () => {
	const Uploaded = z.object({ url: z.string() });
	const answer = (body: unknown) =>
		vi.stubGlobal(
			"fetch",
			vi
				.fn()
				.mockResolvedValue({ ok: true, json: () => Promise.resolve(body) }),
		);

	it("returns the body parsed through the caller's schema", async () => {
		answer({ url: "https://blob/img.png", etag: "abc" });

		await expect(apiJson("/api/upload/image", Uploaded)).resolves.toEqual({
			url: "https://blob/img.png",
		});
	});

	it("throws when the route answers a shape the caller did not ask for", async () => {
		answer({ href: "https://blob/img.png" });

		await expect(apiJson("/api/upload/image", Uploaded)).rejects.toThrow(
			ZodError,
		);
	});
});

describe("query params", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		fetchMock = vi.fn().mockResolvedValue({ ok: true });
		vi.stubGlobal("fetch", fetchMock);
	});

	it("appends encoded params", async () => {
		await apiFetch("/api/v1/speech/voices", { params: { gender: "feminine" } });

		expect(fetchMock).toHaveBeenCalledWith(
			"/api/v1/speech/voices?gender=feminine",
			expect.anything(),
		);
	});

	it("drops undefined values and an empty query string", async () => {
		const params = { age: undefined } as unknown as Record<string, string>;

		await apiFetch("/api/v1/speech/voices", { params });

		expect(fetchMock).toHaveBeenCalledWith(
			"/api/v1/speech/voices",
			expect.anything(),
		);
	});
});
