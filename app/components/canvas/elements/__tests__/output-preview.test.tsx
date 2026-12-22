// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	chooseTileMenuItem,
	click,
	mountOnCanvas,
} from "@/app/components/canvas/__tests__/_mount";
import type { ContentElement } from "@/lib/canvas/types";
import type { GenerateControls } from "@/app/components/canvas/hooks/use-generate";
import { formatDateTime } from "@/lib/format";
import { OutputPreview } from "../output-preview";

const cancel = vi.fn();
let controls: Pick<GenerateControls, "job" | "result" | "error">;
const ELEMENT_ID = "image-1";
const IMAGE: ContentElement = {
	id: ELEMENT_ID,
	type: "image",
	children: [{ id: "t", text: "" }],
};
vi.mock("../generate-controls-context", () => ({
	useGenerateControls: () => ({
		...controls,
		element: IMAGE,
		cancel,
	}),
}));

const loadHistory = vi.fn();
const CREATED_AT = "2026-11-29T15:04:00.000Z";
vi.mock("@/app/components/canvas/hooks/use-element-history", () => ({
	useElementHistory: () => ({
		versions: [{ createdAt: CREATED_AT }],
		activeIndex: 0,
	}),
	useLoadElementHistory: () => loadHistory,
}));

const FOX = "https://cdn.example/fox.png";

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

function show(shown: Partial<typeof controls>) {
	controls = {
		job: null,
		result: null,
		error: null,
		...shown,
	};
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
		expect(loadHistory).not.toHaveBeenCalled();

		await chooseTileMenuItem("Image", "View larger");

		expect(
			document.body.querySelector('[role="dialog"] img')?.getAttribute("src"),
		).toBe(FOX);
		expect(loadHistory).toHaveBeenCalledWith(ELEMENT_ID);
		expect(
			document.body.querySelector(
				'[role="dialog"] [data-slot="dialog-description"]',
			)?.textContent,
		).toContain(`Created ${formatDateTime(CREATED_AT)}`);
	});

	it("marks an uploaded result", async () => {
		await show({ result: { imageUrl: FOX, durationSec: 0, uploaded: true } });

		expect(document.body.textContent).toContain("Uploaded");
	});

	it("cancels a generation running over an earlier result", async () => {
		await show({
			job: { state: "generating", startedAt: 0 },
			result: { imageUrl: FOX, durationSec: 0 },
		});

		await click('button[aria-label="Cancel generation"]');

		expect(cancel).toHaveBeenCalledOnce();
	});

	it("says what went wrong when its mark is opened", async () => {
		await show({ error: "The model refused the prompt" });
		expect(document.body.textContent).not.toContain(
			"The model refused the prompt",
		);

		await act(async () =>
			document.body
				.querySelector<HTMLButtonElement>(
					'button[aria-label="Generation failed: show error"]',
				)
				?.click(),
		);

		expect(document.body.textContent).toContain("The model refused the prompt");
	});
});
