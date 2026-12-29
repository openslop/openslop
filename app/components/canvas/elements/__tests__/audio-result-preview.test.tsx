// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { volumeToGain } from "@/lib/canvas/element-attributes";
import type { AssetResult } from "@/lib/connectors/types";
import type { GenerationJob } from "@/lib/generation/element-generation";
import { AudioResultPreview } from "../audio-result-preview";

vi.mock("@/lib/components/waveform-bars", () => ({
	WaveformBars: () => null,
}));
let element: { type: string; layoutAttributes: { volume: string } };
let job: GenerationJob | null = null;
let result: AssetResult | null;
let error: string | null;
const cancel = vi.fn();
vi.mock("@/app/components/canvas/elements/generate-controls-context", () => ({
	useGenerateControls: () => ({
		element,
		job,
		queuedReason: null,
		error,
		cancel,
		result,
	}),
}));

let canvas: ReturnType<typeof mountOnCanvas>;

function renderPreview() {
	canvas.render(
		<TooltipProvider>
			<AudioResultPreview />
		</TooltipProvider>,
	);
}

beforeEach(() => {
	element = { type: "sound", layoutAttributes: { volume: "2" } };
	job = null;
	result = { audioUrl: "https://audio/sfx.mp3", durationSec: 2 };
	error = null;
	canvas = mountOnCanvas();
	renderPreview();
});

afterEach(() => canvas.unmount());

const audio = () => {
	const found = document.body.querySelector("audio");
	if (!found) throw new Error("no audio rendered");
	return found;
};

describe("AudioResultPreview", () => {
	it("applies a volume change to the audio already playing", async () => {
		const playing = audio();

		element = { type: "sound", layoutAttributes: { volume: "9" } };
		renderPreview();

		expect(audio()).toBe(playing);
		expect(playing.volume).toBe(volumeToGain(9));
	});

	it("swaps the result for the generating animation while it regenerates", () => {
		job = { state: "generating", startedAt: 0 };
		renderPreview();

		expect(document.body.querySelector("audio")).toBeNull();
		expect(document.body.querySelector("canvas")).not.toBeNull();
	});

	it("cancels a queued regeneration while its result still plays", async () => {
		job = { state: "queued" };
		renderPreview();

		await click('button[aria-label="Cancel generation"]');

		expect(cancel).toHaveBeenCalledOnce();
		expect(audio().src).toBe("https://audio/sfx.mp3");
	});

	it("cancels a first generation, before there is anything to play", async () => {
		result = null;
		job = { state: "generating", startedAt: 0 };
		renderPreview();

		await click('button[aria-label="Cancel generation"]');

		expect(cancel).toHaveBeenCalledOnce();
	});

	it("says why the audio failed to generate", async () => {
		result = null;
		error = "The model refused the prompt";
		renderPreview();

		await click('button[aria-label="Generation failed: show error"]');

		expect(document.body.textContent).toContain("The model refused the prompt");
	});
});
