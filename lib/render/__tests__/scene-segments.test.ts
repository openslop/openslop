import { describe, expect, it } from "vitest";
import { toFrames } from "../frames";
import type { ResolvedElement, Sequence } from "../types";
import {
	buildSceneSegments,
	findAdjacentSegmentStart,
	findSegmentAtFrame,
	type SceneSegment,
} from "../scene-segments";
import { blankScene } from "../blank-scene";
import { layoutOf } from "./_layout";
import { resolvedElement } from "./_resolved-element";

const seg = (
	sceneId: string,
	start: number,
	duration: number,
): SceneSegment => ({
	sceneId,
	start,
	duration,
	label: sceneId,
	thumbnail: null,
});

const segments: SceneSegment[] = [
	seg("a", 0, 2),
	seg("b", 2, 3),
	seg("c", 5, 1),
];

const FPS = 24;

/** Starts on `frame` but a hair after it, so `toFrames` rounds back down. */
const unalignedStart = (frame: number, fps: number) => (frame + 0.2) / fps;

describe("findSegmentAtFrame", () => {
	it("returns the first segment for frames before any end", () => {
		expect(findSegmentAtFrame(segments, 0, FPS)).toBe(segments[0]);
		expect(findSegmentAtFrame(segments, 47, FPS)).toBe(segments[0]);
	});

	it("crosses to the next segment exactly at the previous boundary", () => {
		expect(findSegmentAtFrame(segments, 48, FPS)).toBe(segments[1]);
		expect(findSegmentAtFrame(segments, 120, FPS)).toBe(segments[2]);
	});

	it("returns the last segment at or beyond the total duration", () => {
		expect(findSegmentAtFrame(segments, 143, FPS)).toBe(segments[2]);
		expect(findSegmentAtFrame(segments, 144, FPS)).toBe(segments[2]);
		expect(findSegmentAtFrame(segments, 9999, FPS)).toBe(segments[2]);
	});

	it.each([24, 25, 30])(
		"resolves a start that rounds down to its own segment at %ifps",
		(fps) => {
			const start = unalignedStart(151, fps);
			const unaligned = [seg("a", 0, start), seg("b", start, 2)];
			const frame = toFrames(start, fps);
			expect(frame).toBe(151);
			expect(findSegmentAtFrame(unaligned, frame, fps)).toBe(unaligned[1]);
		},
	);
});

describe("findAdjacentSegmentStart", () => {
	it("finds the next start after the frame", () => {
		expect(findAdjacentSegmentStart(segments, 0, FPS, 1)).toBe(48);
		expect(findAdjacentSegmentStart(segments, 60, FPS, 1)).toBe(120);
	});

	it("goes back to the start of the scene once a second of it has played", () => {
		expect(findAdjacentSegmentStart(segments, 48 + FPS, FPS, -1)).toBe(48);
	});

	it("goes back another scene from the first second, so playback can't hold it on one", () => {
		expect(findAdjacentSegmentStart(segments, 120, FPS, -1)).toBe(48);
		expect(findAdjacentSegmentStart(segments, 48 + 5, FPS, -1)).toBe(0);
	});

	it("goes back to the start of the video from anywhere in its first scene", () => {
		expect(findAdjacentSegmentStart(segments, 5, FPS, -1)).toBe(0);
		expect(findAdjacentSegmentStart(segments, 40, FPS, -1)).toBe(0);
	});

	it("has nothing after the last scene, or without scenes", () => {
		expect(findAdjacentSegmentStart(segments, 120, FPS, 1)).toBeUndefined();
		expect(findAdjacentSegmentStart([], 0, FPS, 1)).toBeUndefined();
		expect(findAdjacentSegmentStart([], 0, FPS, -1)).toBeUndefined();
	});

	it("steps past a start that falls between frames instead of staying on it", () => {
		const unaligned = [
			seg("a", 0, 6),
			seg("b", unalignedStart(151, FPS), 6),
			seg("c", unalignedStart(307, FPS), 6),
		];
		expect(findAdjacentSegmentStart(unaligned, 0, FPS, 1)).toBe(151);
		expect(findAdjacentSegmentStart(unaligned, 151, FPS, 1)).toBe(307);
		expect(findAdjacentSegmentStart(unaligned, 307, FPS, -1)).toBe(151);
	});
});

const resolved = (url: string, scene = { id: "s1", number: 1 }) =>
	resolvedElement({
		id: `${url}-el`,
		type: "image",
		url,
		sceneId: scene.id,
		sceneNumber: scene.number,
	});

const sequence = (
	start: number,
	duration: number,
	element: ResolvedElement,
): Sequence => ({ element, start, duration, minDuration: 0 });

const segmentsOf = (series: Sequence[], transitionDurationSec = 0) =>
	buildSceneSegments({ ...layoutOf([]), series, transitionDurationSec });

describe("buildSceneSegments", () => {
	it("maps each series entry to a segment", () => {
		const segments = segmentsOf([sequence(0, 2, resolved("a.png"))]);
		expect(segments).toEqual([
			{
				sceneId: "s1",
				start: 0,
				duration: 2,
				label: "Scene 1",
				thumbnail: { url: "a.png", kind: "image" },
			},
		]);
	});

	it("shows a trimmed video from its trim start", () => {
		const clip = {
			...resolved("long.mp4"),
			type: "video" as const,
			mediaDurationSec: 120,
			trimStartSec: 30,
			trimDurationSec: 15,
		};
		const [segment] = segmentsOf([sequence(0, 15, clip)]);
		expect(segment.thumbnail).toEqual({ url: "long.mp4#t=30", kind: "video" });
	});

	it("trims the previous segment by the transition overlap", () => {
		const segments = segmentsOf(
			[
				sequence(0, 2, resolved("a.png")),
				sequence(2, 3, resolved("b.png", { id: "s2", number: 2 })),
			],
			0.5,
		);
		expect(segments.map((s) => s.duration)).toEqual([1.5, 3]);
	});

	it("spans every sequence of a scene, up to where the next scene starts", () => {
		const segments = buildSceneSegments(
			layoutOf(
				[
					resolvedElement({ id: "shot", type: "image", trimDurationSec: 3 }),
					resolvedElement({ id: "clip", type: "video", trimDurationSec: 2 }),
					resolvedElement({ id: "voice", type: "speech", trimDurationSec: 4 }),
					resolvedElement({
						id: "next",
						type: "image",
						trimDurationSec: 2,
						sceneId: "s2",
					}),
				],
				{ transitionType: "fade" },
			),
		);
		expect(segments.map((s) => s.sceneId)).toEqual(["s1", "s2"]);
		expect(segments[0].duration).toBeCloseTo(segments[1].start);
	});

	it("gives a blank scene the scene of the element that opened it", () => {
		const speech = resolved("n.mp3", { id: "s2", number: 2 });
		const [segment] = segmentsOf([sequence(0, 2, blankScene(speech))]);
		expect(segment).toMatchObject({
			sceneId: "s2",
			label: "Scene 2",
			start: 0,
			duration: 2,
		});
	});
});
