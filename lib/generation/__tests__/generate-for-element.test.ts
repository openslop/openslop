import { describe, expect, it, vi } from "vitest";
import type { AssetResult, PluginContext } from "@/lib/connectors/types";
import { DEFAULT_MODELS } from "@/lib/connectors/models";

const mockGenerate =
	vi.fn<(params: unknown, context: PluginContext) => Promise<AssetResult>>();

const pollJob = vi.fn();
vi.mock("@/lib/gateway/http", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/gateway/http")>()),
	pollJob: (...args: unknown[]) => pollJob(...args),
}));

vi.mock("@/lib/connectors/factory", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/connectors/factory")>()),
	createConnector: vi.fn(() => ({ generate: mockGenerate })),
}));

import { AssetBundle } from "@/lib/api/asset-bundle";
import { awaitElementJob, generateForElement } from "../generate-for-element";
import { createConnector } from "@/lib/connectors/factory";
import { imageNode } from "./_graph";

const node = imageNode("a sunset", [], {
	attributes: { width: "1024" },
	reads: { "the art style": "noir" },
});

describe("generateForElement", () => {
	it("generates on the request's connector, booked to its project, with the node's inputs, dependency results and signal", async () => {
		const expected: AssetResult = { imageUrl: "img.png", durationSec: 0 };
		mockGenerate.mockResolvedValue(expected);
		const dependencies = {
			previousVisual: { imageUrl: "frame.png", durationSec: 0 },
		};
		const { signal } = new AbortController();

		const result = await generateForElement(node, dependencies, { signal });

		expect(createConnector).toHaveBeenCalledWith(
			"image",
			DEFAULT_MODELS.image,
			"project-1",
			{},
		);
		expect(mockGenerate).toHaveBeenCalledWith(
			{ prompt: "a sunset", width: "1024" },
			{ dependencies, reads: { "the art style": "noir" }, signal },
		);
		expect(result).toBe(expected);
	});

	it("propagates errors from connector.generate", async () => {
		mockGenerate.mockRejectedValue(new Error("generation failed"));

		await expect(generateForElement(node, {})).rejects.toThrow(
			"generation failed",
		);
	});
});

describe("awaitElementJob", () => {
	it("polls the job with the signal and returns its bundle as the element's result", async () => {
		pollJob.mockResolvedValue({
			jobId: "job-1",
			status: "completed",
			error: null,
			costUsd: 0.5,
			result: {
				id: "b1",
				type: "video",
				provider: "fal",
				result: { video: "out.mp4" },
				metadata: { durationSec: 5 },
			},
		});
		const { signal } = new AbortController();

		const result = await awaitElementJob(
			{ jobId: "job-1", connectorType: "video" },
			signal,
		);

		expect(pollJob).toHaveBeenCalledWith("job-1", signal);
		expect(result).toEqual({
			videoUrl: `${AssetBundle.buildUrl("video", "fal", "b1")}/out.mp4`,
			durationSec: 5,
			costUsd: 0.5,
		});
	});
});
