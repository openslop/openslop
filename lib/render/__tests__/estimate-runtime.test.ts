import { describe, expect, it } from "vitest";
import type { Descendant } from "slate";
import { VideoSettingsSchema } from "@/lib/project/video-settings";
import { estimateSpeechSec } from "@/lib/project/video-length";
import {
	EMPTY_SNAPSHOT,
	type ElementSnapshot,
} from "@/lib/generation/snapshots";
import type { TransitionType } from "../transitions";
import { estimateRuntime } from "../estimate-runtime";
import { layoutOf } from "./_layout";
import { element, scene, words } from "./_script";

const runtime = (
	script: Descendant[],
	transitionType: TransitionType = "none",
	held: Record<string, ElementSnapshot> = {},
) =>
	estimateRuntime(
		script,
		{ ...VideoSettingsSchema.parse({}), transitionType },
		(id) => held[id] ?? EMPTY_SNAPSHOT,
	);

const video = (durationSec: number, pinned: boolean): ElementSnapshot => ({
	...EMPTY_SNAPSHOT,
	result: { videoUrl: "https://example.com/clip.mp4", durationSec },
	pinned,
});

describe("estimateRuntime", () => {
	it("adds up every visual's time on screen, not just the speech over it", () => {
		expect(
			runtime([
				scene(
					element("video", "A fox runs.", { duration: "10" }),
					element("video", "It stops.", { duration: "8" }),
				),
			]),
		).toBe(18);
	});

	it("holds a video for its trim, or longer for the speech after it", () => {
		expect(
			runtime([
				scene(
					element("video", "A pan.", { duration: "8", trimEnd: "5" }),
					element("speech", words(9)),
					element("video", "A zoom.", { duration: "4" }),
					element("speech", words(90)),
				),
			]),
		).toBe(5 + estimateSpeechSec(90));
	});

	it("cuts an uploaded video's trims from its own length, not the scripted duration", () => {
		const first = element("video", "", { trimStart: "30", trimEnd: "45" });
		const second = element("video", "", { trimStart: "60", trimEnd: "80" });

		expect(
			runtime([scene(first, second)], "none", {
				[first.id]: video(120, true),
				[second.id]: video(120, true),
			}),
		).toBe(15 + 20);
	});

	it("counts an untrimmed upload at its own length", () => {
		const clip = element("video", "");

		expect(runtime([scene(clip)], "none", { [clip.id]: video(60, true) })).toBe(
			60,
		);
	});

	it("counts a pinned video whose regeneration failed at its scripted duration", () => {
		const clip = element("video", "A fox runs.", { duration: "8" });

		expect(
			runtime([scene(clip)], "none", {
				[clip.id]: { ...EMPTY_SNAPSHOT, pinned: true },
			}),
		).toBe(8);
	});

	it("counts a generated video at its scripted duration, which a regeneration makes it", () => {
		const clip = element("video", "A fox runs.", { duration: "8" });

		expect(runtime([scene(clip)], "none", { [clip.id]: video(5, false) })).toBe(
			8,
		);
	});

	it("holds a still for the speech after it, and at least a second", () => {
		expect(
			runtime([
				scene(
					element("image", "A forest."),
					element("speech", words(90)),
					element("image", "A clearing."),
					element("music", "Soft piano."),
				),
			]),
		).toBe(estimateSpeechSec(90) + 1);
	});

	it("holds a still until its trim end, past the speech after it", () => {
		const held = (trimEnd: string) =>
			runtime([
				scene(
					element("image", "A forest.", { trimEnd }),
					element("speech", words(9)),
				),
			]);
		expect(held("6")).toBe(6);
		expect(held("1")).toBe(estimateSpeechSec(9));
	});

	it("counts speech before the first visual, which plays over a blank scene", () => {
		expect(
			runtime([
				scene(element("speech", words(180)), element("image", "A forest.")),
			]),
		).toBe(estimateSpeechSec(180) + 1);
	});

	it("overlaps each scene after the first by the transition the layout snaps to frames", () => {
		const script = [
			scene(element("speech", words(30))),
			scene(element("image", "A forest."), element("image", "A river.")),
		];

		expect(runtime(script, "fade")).toBeCloseTo(
			runtime(script) -
				2 * layoutOf([], { transitionType: "fade" }).transitionDurationSec,
		);
	});

	it("estimates a speech-only script by its speech", () => {
		expect(runtime([scene(element("speech", words(90)))])).toBe(
			estimateSpeechSec(90),
		);
	});

	it("estimates an empty canvas as nothing", () => {
		expect(runtime([])).toBe(0);
	});
});
