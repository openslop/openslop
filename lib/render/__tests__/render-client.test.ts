import { beforeEach, describe, expect, it, vi } from "vitest";
import { toCaption } from "@/lib/captions/word-captions";
import { apiJson, UnreachableError } from "@/lib/clients/http";
import { RenderHandle, RenderProgress } from "../render-api";
import type { RenderLayout } from "../types";
import { runRender, type RenderUpdate } from "../render-client";
import { layoutOf } from "./_layout";
import { resolvedElement } from "./_resolved-element";

vi.mock("@/lib/clients/http", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/clients/http")>()),
	apiJson: vi.fn(),
}));

const apiJsonMock = vi.mocked(apiJson);

const LAYOUT = { series: [], sequences: {} } as unknown as RenderLayout;
const HANDLE = { renderId: "r1", bucketName: "b1" };

/** Drains the generator while letting the poll delay elapse between yields. */
async function collect(
	updates: AsyncGenerator<RenderUpdate>,
): Promise<RenderUpdate[]> {
	const seen: RenderUpdate[] = [];
	const settled = (async () => {
		for await (const update of updates) seen.push(update);
	})().then(
		() => null,
		(err: unknown) => err,
	);
	await vi.runAllTimersAsync();
	const failure = await settled;
	if (failure) throw failure;
	return seen;
}

beforeEach(() => {
	vi.useFakeTimers();
});

describe("runRender", () => {
	it("submits the layout, then polls until the output is ready", async () => {
		apiJsonMock
			.mockResolvedValueOnce(HANDLE)
			.mockResolvedValueOnce({ type: "progress", progress: 0.4 })
			.mockResolvedValueOnce({ type: "done", url: "/out.mp4", size: 1024 });

		const seen = await collect(runRender(LAYOUT, "720p"));

		expect(seen).toEqual([
			{ type: "progress", progress: 0 },
			{ type: "progress", progress: 0.4 },
			{ type: "done", url: "/out.mp4", size: 1024 },
		]);
		expect(apiJsonMock).toHaveBeenNthCalledWith(
			1,
			"/api/render",
			RenderHandle,
			{ method: "POST", body: { inputProps: LAYOUT, resolution: "720p" } },
		);
		expect(apiJsonMock).toHaveBeenNthCalledWith(
			2,
			"/api/render/progress",
			RenderProgress,
			{ method: "POST", body: HANDLE },
		);
	});

	it("sends each clip only the words it shows", async () => {
		apiJsonMock
			.mockResolvedValueOnce(HANDLE)
			.mockResolvedValueOnce({ type: "done", url: "/out.mp4", size: 1024 });
		const shown = toCaption("shown", 11, 12);
		const clip = {
			trimStartSec: 10,
			trimDurationSec: 5,
			mediaDurationSec: 60,
			captions: [toCaption("before", 1, 2), shown, toCaption("after", 30, 31)],
		};

		await collect(
			runRender(
				layoutOf([
					resolvedElement({ id: "vid", type: "video", ...clip }),
					resolvedElement({ id: "line", type: "speech", ...clip }),
				]),
				"720p",
			),
		);

		const sent = { element: { captions: [shown] } };
		expect(apiJsonMock.mock.calls[0][2]).toMatchObject({
			body: { inputProps: { series: [sent], sequences: { speech: [sent] } } },
		});
	});

	it("keeps polling when a progress request never reaches the server", async () => {
		apiJsonMock
			.mockResolvedValueOnce(HANDLE)
			.mockRejectedValueOnce(new UnreachableError(new TypeError()))
			.mockResolvedValueOnce({ type: "done", url: "/out.mp4", size: 1024 });

		const seen = await collect(runRender(LAYOUT, "1080p"));

		expect(seen.at(-1)).toEqual({
			type: "done",
			url: "/out.mp4",
			size: 1024,
		});
		expect(apiJsonMock).toHaveBeenCalledTimes(3);
	});

	it("gives up when the server stays unreachable", async () => {
		apiJsonMock
			.mockResolvedValueOnce(HANDLE)
			.mockRejectedValue(new UnreachableError(new TypeError()));

		await expect(collect(runRender(LAYOUT, "1080p"))).rejects.toThrow(
			UnreachableError,
		);
	});

	it("throws the upstream message when the render fails", async () => {
		apiJsonMock
			.mockResolvedValueOnce(HANDLE)
			.mockResolvedValueOnce({ type: "error", message: "Render failed" });

		await expect(collect(runRender(LAYOUT, "1080p"))).rejects.toThrow(
			"Render failed",
		);
	});

	it("propagates a failure to start the render", async () => {
		apiJsonMock.mockRejectedValueOnce(new Error("Unauthorized"));

		await expect(collect(runRender(LAYOUT, "1080p"))).rejects.toThrow(
			"Unauthorized",
		);
	});
});
