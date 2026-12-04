import { describe, expect, it } from "vitest";
import { runTransformPrompt } from "../plugins";
import { DEFAULT_CONNECTOR_REGISTRY } from "../registry";
import { VIDEO_OUTPUT_RULES } from "../video/plugins/output-rules";
import { pluginCtx } from "./_plugin-ctx";

describe("video output rules plugin", () => {
	it("ends every video prompt with the output rules", async () => {
		await expect(
			runTransformPrompt(
				DEFAULT_CONNECTOR_REGISTRY.video.plugins ?? [],
				"Shot 1: A wide shot of a harbour at dawn. Sound: gulls far off. ",
				pluginCtx(),
			),
		).resolves.toBe(
			`Shot 1: A wide shot of a harbour at dawn. Sound: gulls far off. ${VIDEO_OUTPUT_RULES}`,
		);
	});
});
