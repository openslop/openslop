// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	chooseTileMenuItem,
	click,
	mountOnCanvas,
} from "@/app/components/canvas/__tests__/_mount";
import type { AssetResult } from "@/lib/connectors/types";
import type { GenerationStatus } from "@/lib/generation/snapshots";
import { OutputPreview } from "../output-preview";

const cancel = vi.fn();
let generation: {
	status: GenerationStatus;
	result: AssetResult | null;
	error: string | null;
};
vi.mock("../element-generation-context", () => ({
	useElementGeneration: () => ({ ...generation, startedAt: 0, cancel }),
}));

const FOX = "https://cdn.example/fox.png";

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

function show(shown: Partial<typeof generation>) {
	generation = { status: "idle", result: null, error: null, ...shown };
	canvas = mountOnCanvas();
	return canvas.render(
		<TooltipProvider>
			<OutputPreview outputKind="image" name="Image" />
		</TooltipProvider>,
	);
}

describe("OutputPreview", () => {
	it("names the result for a screen reader and opens it larger from its menu", async () => {
		await show({ result: { imageUrl: FOX, durationSec: 0 } });
		expect(
			document.body.querySelector(`img[src="${FOX}"]`)?.getAttribute("alt"),
		).toBe("Image");

		await chooseTileMenuItem("Image", "View larger");

		expect(
			document.body.querySelector('[role="dialog"] img')?.getAttribute("src"),
		).toBe(FOX);
	});

	it("marks an uploaded result", async () => {
		await show({ result: { imageUrl: FOX, durationSec: 0, uploaded: true } });

		expect(document.body.textContent).toContain("Uploaded");
	});

	it("cancels a generation running over an earlier result", async () => {
		await show({
			status: "generating",
			result: { imageUrl: FOX, durationSec: 0 },
		});

		await click('button[aria-label="Cancel generation"]');

		expect(cancel).toHaveBeenCalledOnce();
	});

	it("says what went wrong", async () => {
		await show({ error: "The model refused the prompt" });

		expect(document.body.textContent).toContain("The model refused the prompt");
	});
});
