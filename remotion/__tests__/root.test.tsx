// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { Thumbnail } from "@remotion/player";
import { beforeEach, expect, it, vi } from "vitest";
import { captionFontSizePx } from "@/lib/captions/caption-style";
import { toCaption } from "@/lib/captions/word-captions";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import type { RenderLayout } from "@/lib/render/types";
import { RemotionRoot } from "../root";

type Registered = {
	component: React.FC<RenderLayout>;
	calculateMetadata: (options: { props: RenderLayout }) => {
		durationInFrames: number;
		fps: number;
		width: number;
		height: number;
	};
};

const registered = vi.hoisted(() => ({}) as Registered);
const loadCaptionFont = vi.hoisted(() => vi.fn());

vi.mock("remotion", async (importOriginal) => ({
	...(await importOriginal<typeof import("remotion")>()),
	Composition: (props: Registered) => {
		Object.assign(registered, props);
		return null;
	},
}));
vi.mock("@remotion/media", () => ({ Audio: () => null }));
vi.mock("@/lib/captions/load-caption-font", () => ({ loadCaptionFont }));

beforeEach(() => {
	loadCaptionFont.mockResolvedValue(undefined);
	act(() => createRoot(document.createElement("div")).render(<RemotionRoot />));
});

async function exportedFrame(seconds: number, layout: RenderLayout) {
	const container = document.createElement("div");
	const { durationInFrames } = registered.calculateMetadata({ props: layout });
	await act(async () =>
		createRoot(container).render(
			<Thumbnail
				component={registered.component}
				inputProps={layout}
				compositionWidth={layout.width}
				compositionHeight={layout.height}
				durationInFrames={durationInFrames}
				fps={layout.fps}
				frameToDisplay={Math.round(seconds * layout.fps)}
			/>,
		),
	);
	return container;
}

const scenes = [
	resolvedElement({
		id: "first",
		type: "image",
		url: "https://img/first.png",
		trimDurationSec: 2,
		motion: "pushIn",
	}),
	resolvedElement({
		id: "last",
		type: "image",
		url: "https://img/last.png",
		trimDurationSec: 2,
	}),
];

const premounted = (image: HTMLElement) =>
	image.closest<HTMLElement>('[style*="opacity"]')?.style.opacity === "0";

const imagesIn = (frame: HTMLElement) =>
	[...frame.querySelectorAll("img")]
		.filter((image) => !premounted(image))
		.map(({ src }) => src);

it("fades the next scene in over the one before it", async () => {
	const frame = await exportedFrame(
		1.8,
		layoutOf(scenes, { transitionType: "fade" }),
	);

	expect(imagesIn(frame)).toEqual([
		"https://img/first.png",
		"https://img/last.png",
	]);
	const next = frame
		.querySelector('img[src*="last"]')
		?.closest<HTMLElement>('[style*="opacity"]');
	expect(Number(next?.style.opacity)).toBeCloseTo(0.5, 1);
});

it("moves a still by the motion it was given", async () => {
	const pose = async (seconds: number) =>
		(await exportedFrame(seconds, layoutOf(scenes)))
			.querySelector("img")
			?.closest<HTMLElement>('[style*="transform"]')?.style.transform;

	expect(await pose(1.5)).not.toBe(await pose(0));
});

it("draws captions only while they are on", async () => {
	const speech = resolvedElement({
		id: "nar",
		type: "speech",
		trimDurationSec: 2,
		mediaDurationSec: 2,
		captions: [toCaption("hello", 0, 1)],
	});

	const on = await exportedFrame(0.5, layoutOf([speech], { captions: true }));
	const off = await exportedFrame(0.5, layoutOf([speech], { captions: false }));

	expect(on.textContent).toBe("hello");
	expect(off.textContent).toBe("");
});

it("draws captions in the look chosen, with the spoken word in its own", async () => {
	const speech = resolvedElement({
		id: "nar",
		type: "speech",
		trimDurationSec: 2,
		mediaDurationSec: 2,
		captions: [toCaption("hello", 0, 1), toCaption("world", 1, 2)],
	});
	const { captionStyle } = layoutOf([]);
	const styled = layoutOf([speech], {
		aspectRatio: "9:16",
		captionStyle: {
			...captionStyle,
			font: "Bangers",
			fontSize: 54,
			casing: "upper",
			activeWord: { ...captionStyle.activeWord, fill: "#ffe14d" },
		},
	});
	const frame = await exportedFrame(1.5, styled);

	const [hello, world] = frame.querySelectorAll("span");
	expect(hello.style.color).toBe(captionStyle.base.fill);
	expect(world.style.color).toBe("#ffe14d");
	expect(world.parentElement?.style.fontFamily).toContain("Bangers");
	expect(world.parentElement?.style.fontSize).toBe(
		`${captionFontSizePx(54, styled.height)}px`,
	);
	expect(world.parentElement?.style.textTransform).toBe("uppercase");
});

it("captures no frame until the caption font has loaded", async () => {
	const font = Promise.withResolvers<void>();
	loadCaptionFont.mockReturnValue(font.promise);

	await exportedFrame(0, layoutOf([]));
	expect(window.remotion_renderReady).toBe(false);

	await act(async () => font.resolve());
	expect(window.remotion_renderReady).toBe(true);
});

it("exports the video to its end, at its own frame rate", () => {
	const video = layoutOf(scenes);

	expect(registered.calculateMetadata({ props: video })).toMatchObject({
		durationInFrames: 4 * video.fps,
		fps: video.fps,
	});
});

it("exports a portrait project at a portrait size", () => {
	const portrait = layoutOf(scenes, { aspectRatio: "9:16" });

	expect(registered.calculateMetadata({ props: portrait })).toMatchObject({
		width: 1080,
		height: 1920,
	});
});

it("draws film grain and RGB split only while they are on", async () => {
	const on = await exportedFrame(
		0,
		layoutOf(scenes, { filmGrain: true, rgbSplit: true }),
	);
	const off = await exportedFrame(0, layoutOf(scenes));

	expect(imagesIn(on)).toContainEqual(expect.stringContaining("grain"));
	expect(on.querySelector("filter")).not.toBeNull();
	expect(imagesIn(off)).toEqual(["https://img/first.png"]);
	expect(off.querySelector("filter")).toBeNull();
});
