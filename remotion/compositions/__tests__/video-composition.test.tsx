// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { Thumbnail } from "@remotion/player";
import type { OffthreadVideo } from "remotion";
import { expect, it, vi } from "vitest";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import { VideoComposition } from "../video-composition";

const footage = vi.hoisted(() => ({ sec: 0, muted: false }));

vi.mock("remotion", async (importOriginal) => {
	const remotion = await importOriginal<typeof import("remotion")>();
	return {
		...remotion,
		OffthreadVideo: ({
			trimBefore = 0,
			muted = false,
		}: Parameters<typeof OffthreadVideo>[0]) => {
			const frame = remotion.useCurrentFrame();
			const { fps } = remotion.useVideoConfig();
			Object.assign(footage, { sec: (trimBefore + frame) / fps, muted });
			return null;
		},
	};
});

function footageAt(seconds: number, { loop }: { loop: boolean }) {
	const layout = layoutOf([
		resolvedElement({
			id: "clip",
			type: "video",
			trimStartSec: 2,
			trimDurationSec: 3,
			mediaDurationSec: 10,
			loop,
		}),
		resolvedElement({
			id: "voice",
			type: "speech",
			trimDurationSec: 6,
			mediaDurationSec: 6,
		}),
	]);
	const root = createRoot(document.createElement("div"));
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
	const shown = { ...footage };
	act(() => root.unmount());
	return shown;
}

it("plays a trimmed video from its in-point, then holds its last frame in silence", () => {
	expect(footageAt(1, { loop: false })).toEqual({ sec: 3, muted: false });

	const held = footageAt(5, { loop: false });
	expect(held.sec).toBeCloseTo(5, 1);
	expect(held.muted).toBe(true);
});

it("restarts a looping video at its in-point, still audible", () => {
	expect(footageAt(4, { loop: true })).toEqual({ sec: 3, muted: false });
});
