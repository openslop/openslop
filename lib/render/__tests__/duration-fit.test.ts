import { describe, expect, it } from "vitest";
import type { ContentElement } from "@/lib/canvas/types";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { versionWith } from "@/lib/generation/__tests__/_generations";
import { buildNode } from "@/lib/generation/generation-graph";
import { estimateVisualSpans, type VisualSpan } from "../visual-spans";
import {
	DURATION_FIT_LEEWAY_SEC,
	durationFits,
	fallsShort,
} from "../duration-fit";
import { element, scene, words } from "./_script";

const span = (over: Partial<VisualSpan> = {}): VisualSpan => ({
	id: "e1",
	type: "video",
	sceneNumber: 1,
	words: 30,
	duration: { sec: 10, maxSec: 15 },
	...over,
});

describe("durationFits", () => {
	it("leaves out a video with no speech under it, which plays its own length", () => {
		expect(durationFits([span({ words: 0 })])).toEqual([]);
	});

	it("covers the speech under a video, plus the leeway", () => {
		const [fit] = durationFits([span({ words: 30 })]);

		expect(fit.needed).toBe(10 + DURATION_FIT_LEEWAY_SEC);
		expect(fit.duration).toBe(11);
		expect(fallsShort(fit)).toBe(false);
	});

	it("snaps up to a whole option rather than under-covering", () => {
		expect(durationFits([span({ words: 20 })])[0].duration).toBe(8);
	});

	it("holds the longest option and reports that it falls short", () => {
		const [fit] = durationFits([span({ words: 120 })]);

		expect(fit.duration).toBe(15);
		expect(fallsShort(fit)).toBe(true);
	});

	it("reaches as far as a longer model goes", () => {
		const [fit] = durationFits([
			span({ words: 60, duration: { sec: 10, maxSec: 30 } }),
		]);

		expect(fit.duration).toBe(21);
		expect(fallsShort(fit)).toBe(false);
	});

	it("leaves stills out, since they carry no duration and already stretch", () => {
		expect(
			durationFits([span({ type: "image", duration: undefined })]),
		).toEqual([]);
	});
});

describe("durationFits over an estimated canvas", () => {
	it("fits a video to the speech that runs on past the scene it sits in", () => {
		const video = element("video", "A pan.", { duration: "4" });
		const script = [
			scene(video, element("speech", words(15))),
			scene(element("speech", words(15))),
		];

		const [fit] = durationFits(estimateVisualSpans(script, () => null));

		expect(fit.span.id).toBe(video.id);
		expect(fit.duration).toBe(11);
	});

	it("never shortens a generated video until it is edited", () => {
		const video = (prompt: string) =>
			element("video", prompt, { duration: "10" });
		const generated = video("A pan.");
		const { inputs } = buildNode(generated, buildCtx([generated]));
		const version = versionWith(
			{ videoUrl: "pan.mp4", durationSec: 10 },
			{ inputs: { ...inputs, dependencies: {} } },
		);
		const fitted = (visual: ContentElement, spoken: number) => {
			const script = [scene(visual, element("speech", words(spoken)))];
			return durationFits(estimateVisualSpans(script, () => version))[0]
				.duration;
		};

		expect(fitted(generated, 12)).toBe(10);
		expect(fitted(generated, 36)).toBe(13);
		expect(fitted(video("A tilt."), 12)).toBe(5);
	});

	it("caps a video at the longest its own model generates", () => {
		const script = [
			scene(
				element("video", "A pan.", {
					provider: "runware",
					model: "Seedance 2.5",
				}),
				element("speech", words(120)),
			),
		];

		const [fit] = durationFits(estimateVisualSpans(script, () => null));

		expect(fit.duration).toBe(30);
		expect(fallsShort(fit)).toBe(true);
	});
});
