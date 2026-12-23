// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { element } from "@/lib/canvas/__tests__/_assets";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import { findElementById } from "@/lib/canvas/editor-ops";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { readyOutcome } from "@/lib/generation/__tests__/_generations";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { buildNode } from "@/lib/generation/generation-graph";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { getPromptText } from "@/lib/generation/inputs";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { ResetEditsButton } from "../reset-edits-button";

const edited = element("fox", "image", "a blue fox", { resolution: "1080p" });
vi.mock("../generate-controls-context", () => ({
	useGenerateControls: () => ({
		element: edited,
		node: buildNode(edited, buildCtx([edited])),
	}),
}));

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

describe("ResetEditsButton", () => {
	it("puts back the prompt and settings the current result was made from", async () => {
		canvas = mountOnCanvas([scene([edited])]);
		canvas.render(
			<GenerationQueueProvider
				initialState={{
					fox: readyOutcome(
						{ imageUrl: "https://cdn.example/fox.png", durationSec: 0 },
						{ inputs: inputsFor("a red fox", { resolution: "720p" }) },
					),
				}}
				storage={noHistory}
			>
				<TooltipProvider>
					<ResetEditsButton />
				</TooltipProvider>
			</GenerationQueueProvider>,
		);

		await click('button[aria-label="Reset"]');

		const [fox] = findElementById(canvas.editor, "fox") ?? [];
		expect(fox && getPromptText(fox)).toBe("a red fox");
		expect(fox?.generationAttributes).toEqual({ resolution: "720p" });
	});
});
