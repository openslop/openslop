// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { volumeToGain } from "@/lib/canvas/element-attributes";
import type { GenerationStatus } from "@/lib/generation/element-generation";
import { AudioResultPreview } from "../audio-result-preview";

vi.mock("@/lib/components/use-peaks", () => ({
	usePeaks: () => ({ status: "ready", peaks: [] }),
}));
let element: { type: string; layoutAttributes: { volume: string } };
let status: GenerationStatus = { state: "idle" };
vi.mock("@/app/components/canvas/elements/element-generation-context", () => ({
	useElementGeneration: () => ({
		element,
		status,
		queuedReason: null,
		error: null,
		result: { audioUrl: "https://audio/sfx.mp3", durationSec: 2 },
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
	status = { state: "idle" };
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
	it("plays the result at the element's volume, the gain the player applies", () => {
		expect(audio().volume).toBe(volumeToGain(2));
	});

	it("applies a volume change to the audio already playing", async () => {
		const playing = audio();

		element = { type: "sound", layoutAttributes: { volume: "9" } };
		renderPreview();

		expect(audio()).toBe(playing);
		expect(playing.volume).toBe(volumeToGain(9));
	});

	it("swaps the result for the generating animation while it regenerates", () => {
		status = { state: "generating", startedAt: 0 };
		renderPreview();

		expect(document.body.querySelector("audio")).toBeNull();
		expect(document.body.querySelector("canvas")).not.toBeNull();
	});
});
