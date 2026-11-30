// @vitest-environment happy-dom

import { Editable, type RenderElementProps } from "slate-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	chooseTileMenuItem,
	click,
	mountOnCanvas,
} from "@/app/components/canvas/__tests__/_mount";
import type { ContentElement, Scene } from "@/lib/canvas/types";
import type { AssetResult } from "@/lib/connectors/types";
import type { GenerationStatus } from "@/lib/generation/snapshots";
import { formatDateTime } from "@/lib/format";
import { OutputPreview } from "../output-preview";

const cancel = vi.fn();
let generation: {
	status: GenerationStatus;
	result: AssetResult | null;
	error: string | null;
};
const ELEMENT_ID = "image-1";
const IMAGE: ContentElement = {
	id: ELEMENT_ID,
	type: "image",
	children: [{ id: "t", text: "" }],
};
vi.mock("../element-generation-context", () => ({
	useElementGeneration: () => ({
		...generation,
		element: IMAGE,
		startedAt: 0,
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

const SCENES: Scene[] = [
	{ id: "s1", type: "scene", children: [] },
	{ id: "s2", type: "scene", children: [IMAGE] },
];

const renderElement = ({
	attributes,
	children,
	element,
}: RenderElementProps) => (
	<div {...attributes}>
		{children}
		{element.id === ELEMENT_ID && (
			<div contentEditable={false}>
				<OutputPreview outputKind="image" name="Image" />
			</div>
		)}
	</div>
);

const FOX = "https://cdn.example/fox.png";

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

function show(shown: Partial<typeof generation>) {
	generation = { status: "idle", result: null, error: null, ...shown };
	canvas = mountOnCanvas(SCENES);
	return canvas.render(
		<TooltipProvider>
			<Editable renderElement={renderElement} />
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
		).toContain(`Scene 2 · Created ${formatDateTime(CREATED_AT)}`);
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
