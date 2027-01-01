// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { Thumbnail } from "@remotion/player";
import { useCurrentFrame, useVideoConfig, type VolumeProp } from "remotion";
import { expect, it, vi } from "vitest";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import { PLACEHOLDER_MEDIA } from "@/lib/render/placeholder";
import type { ResolvedElement } from "@/lib/render/types";
import { VideoComposition } from "../video-composition";

type Played = { sec: number; muted: boolean; volume: VolumeProp };

const played = vi.hoisted(() => new Map<string, Played>());

function Recorder({
	src,
	trimBefore = 0,
	muted = false,
	volume = 1,
}: {
	src: string;
	trimBefore?: number;
	muted?: boolean;
	volume?: VolumeProp;
}) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	played.set(src, { sec: (trimBefore + frame) / fps, muted, volume });
	return null;
}

vi.mock("remotion", async (importOriginal) => ({
	...(await importOriginal<typeof import("remotion")>()),
	OffthreadVideo: Recorder,
}));
vi.mock("@remotion/media", () => ({ Audio: Recorder }));

function playedAt(seconds: number, elements: ResolvedElement[]) {
	const layout = layoutOf(elements);
	const root = createRoot(document.createElement("div"));
	played.clear();
	act(() =>
		root.render(
			<Thumbnail
				component={VideoComposition}
				inputProps={layout}
				compositionWidth={layout.width}
				compositionHeight={layout.height}
				durationInFrames={layout.totalFrames}
				fps={layout.fps}
				frameToDisplay={Math.round(seconds * layout.fps)}
			/>,
		),
	);
	act(() => root.unmount());
	return Object.fromEntries(played);
}

const clip = (overrides: Partial<ResolvedElement>) =>
	resolvedElement({
		id: "clip",
		type: "video",
		url: "clip.mp4",
		trimStartSec: 2,
		trimDurationSec: 3,
		mediaDurationSec: 10,
		...overrides,
	});

const voice = (overrides: Partial<ResolvedElement> = {}) =>
	resolvedElement({
		id: "voice",
		type: "speech",
		url: "voice.mp3",
		trimDurationSec: 6,
		mediaDurationSec: 6,
		...overrides,
	});

it("plays a trimmed video from its in-point, then holds its last frame in silence", () => {
	const elements = [clip({ loop: false }), voice()];
	expect(playedAt(1, elements)["clip.mp4"]).toMatchObject({
		sec: 3,
		muted: false,
	});

	const held = playedAt(5, elements)["clip.mp4"];
	expect(held?.sec).toBeCloseTo(5, 1);
	expect(held?.muted).toBe(true);
});

it("plays only the speech over a video with nothing generated", () => {
	const missing = clip({ ...PLACEHOLDER_MEDIA, id: "missing" });
	expect(Object.keys(playedAt(5, [clip({}), missing, voice()]))).toEqual([
		"voice.mp3",
	]);
});

it("restarts a looping video at its in-point, still audible", () => {
	expect(
		playedAt(4, [clip({ loop: true }), voice()])["clip.mp4"],
	).toMatchObject({ sec: 3, muted: false });
});

it("plays a speech where it falls in the video, from its in-point", () => {
	const second = voice({ id: "second", url: "second.mp3", trimStartSec: 1 });

	expect(
		playedAt(8, [clip({ loop: true }), voice(), second])["second.mp3"],
	).toMatchObject({ sec: 3 });
});

it("keeps a video and a speech silent at volume zero", () => {
	const sounds = playedAt(1, [clip({ volume: 0 }), voice({ volume: 0 })]);

	expect(sounds["clip.mp4"]?.volume).toBe(0);
	expect(sounds["voice.mp3"]?.volume).toBe(0);
});

it("eases music in and out of silence, at its set level in between", () => {
	const music = resolvedElement({
		id: "bed",
		type: "music",
		url: "bed.mp3",
		trimDurationSec: 10,
		mediaDurationSec: 10,
		volume: 10,
	});
	const bed = playedAt(1, [music, clip({ trimDurationSec: 10 })])["bed.mp3"];

	const volume = bed?.volume;
	if (typeof volume !== "function") throw new Error("Expected a fade");
	expect(volume(0)).toBe(0);
	expect(volume(5 * 24)).toBe(1);
	expect(volume(10 * 24)).toBe(0);
});
