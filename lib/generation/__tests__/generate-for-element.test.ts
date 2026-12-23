import { describe, expect, it, vi } from "vitest";
import type { AssetResult, PluginContext } from "@/lib/connectors/types";
import { DEFAULT_MODELS } from "@/lib/connectors/models";

const mockGenerate =
	vi.fn<(params: unknown, context: PluginContext) => Promise<AssetResult>>();

vi.mock("@/lib/connectors/factory", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/connectors/factory")>()),
	createElementConnector: vi.fn(() => ({ generate: mockGenerate })),
}));

import { generateForElement } from "../generate-for-element";
import { createElementConnector } from "@/lib/connectors/factory";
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

		const result = await generateForElement(node, dependencies, signal);

		expect(createElementConnector).toHaveBeenCalledWith(
			expect.objectContaining({
				connectorType: "image",
				model: DEFAULT_MODELS.image,
				projectId: "project-1",
			}),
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
