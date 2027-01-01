import { describe, expect, it } from "vitest";
import {
	BACKGROUND_FADE_SEC,
	audioFadeSec,
	loopCrossfadeSec,
	loopStrideSec,
} from "../audio-fade";
import { audioVolume } from "../audio-volume";
import { toFrames } from "../frames";
import { FPS, type ResolvedElement } from "../types";
import { resolvedElement } from "./_resolved-element";

const el = (overrides: Partial<ResolvedElement>) =>
	resolvedElement({
		id: "e1",
		type: "sound",
		trimDurationSec: 4,
		...overrides,
	});

describe("loopCrossfadeSec", () => {
	it("never overlaps more than half a copy", () => {
		expect(loopCrossfadeSec(el({ loops: 3, trimDurationSec: 0.1 }))).toBe(0.05);
	});
});

describe("audioFadeSec", () => {
	it("eases a background bed in and out at its own edges", () => {
		expect(
			audioFadeSec(el({ type: "music", role: "background", loops: 4 })),
		).toBe(BACKGROUND_FADE_SEC);
	});

	it("holds a one-shot effect and speech at full volume", () => {
		expect(audioFadeSec(el({ loops: 1 }))).toBe(0);
		expect(audioFadeSec(el({ type: "speech", role: "overlay" }))).toBe(0);
	});
});

describe("a looping effect's copies", () => {
	it("keep one level as each fades into the next", () => {
		const element = el({ trimDurationSec: 0.5, loops: 2 });
		const fadeFrames = toFrames(audioFadeSec(element), FPS);
		const volume = audioVolume(
			1,
			toFrames(element.trimDurationSec, FPS),
			fadeFrames,
		);
		if (typeof volume !== "function") throw new Error("Expected function");
		const next = toFrames(loopStrideSec(element), FPS);
		expect(volume(next) + volume(0)).toBeCloseTo(1);
		expect(volume(next + 2) + volume(2)).toBeCloseTo(1);
	});
});
