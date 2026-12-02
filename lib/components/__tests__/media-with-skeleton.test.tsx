// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MediaWithSkeleton } from "../media-with-skeleton";

const posters = vi.hoisted(() => ({
	asked: [] as [string, number][],
}));

vi.mock("@/lib/connectors/video/capture-frames", () => ({
	videoPoster: (src: string, sec: number) => {
		posters.asked.push([src, sec]);
		return Promise.resolve(new Blob(["jpeg"], { type: "image/jpeg" }));
	},
}));

// happy-dom leaves out the standard readyState constants.
Object.assign(HTMLMediaElement, { HAVE_NOTHING: 0, HAVE_METADATA: 1 });

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

function render(alt = "", videoInteractive = true) {
	root = createRoot(container);
	act(() =>
		root.render(
			<MediaWithSkeleton
				outputKind="video"
				src="https://vid/a.mp4"
				alt={alt}
				atSec={videoInteractive ? undefined : 12}
				videoInteractive={videoInteractive}
			/>,
		),
	);
}

afterEach(() => {
	act(() => root.unmount());
});

const video = () => {
	const element = container.querySelector("video");
	if (!element) throw new Error("no video rendered");
	return element;
};

const shimmering = () =>
	container.querySelector('[data-slot="skeleton"]') !== null;

function settle(media: HTMLMediaElement, state: Partial<HTMLMediaElement>) {
	for (const [key, value] of Object.entries(state))
		Object.defineProperty(media, key, { value, configurable: true });
}

describe("MediaWithSkeleton interactive video", () => {
	it("names the video with its alt text", () => {
		render("Scene preview");
		expect(video().getAttribute("aria-label")).toBe("Scene preview");
	});

	it("shimmers until the video has its metadata", () => {
		render();
		expect(shimmering()).toBe(true);

		settle(video(), { readyState: HTMLMediaElement.HAVE_METADATA });
		act(() => video().dispatchEvent(new Event("loadedmetadata")));

		expect(shimmering()).toBe(false);
	});

	it("stops shimmering when the video fails to load", () => {
		render();

		settle(video(), { error: {} as MediaError });
		act(() => video().dispatchEvent(new Event("error")));

		expect(shimmering()).toBe(false);
	});

	it("does not shimmer for a video that loaded before React subscribed", () => {
		const readyState = Object.getOwnPropertyDescriptor(
			HTMLMediaElement.prototype,
			"readyState",
		);
		Object.defineProperty(HTMLMediaElement.prototype, "readyState", {
			get: () => HTMLMediaElement.HAVE_METADATA,
			configurable: true,
		});
		try {
			render();
			expect(shimmering()).toBe(false);
		} finally {
			if (readyState)
				Object.defineProperty(
					HTMLMediaElement.prototype,
					"readyState",
					readyState,
				);
		}
	});
});

describe("MediaWithSkeleton video thumbnail", () => {
	const poster = () => container.querySelector("img");

	it("shows a still from the time asked for, with no video element", async () => {
		posters.asked = [];
		render("Scene preview", false);
		await act(async () => {});

		expect(container.querySelector("video")).toBeNull();
		expect(poster()?.getAttribute("alt")).toBe("Scene preview");
		expect(poster()?.getAttribute("src")).toMatch(/^blob:/);
		expect(posters.asked).toEqual([["https://vid/a.mp4", 12]]);
	});

	it("shimmers until the still has loaded", async () => {
		const complete = Object.getOwnPropertyDescriptor(
			HTMLImageElement.prototype,
			"complete",
		);
		Object.defineProperty(HTMLImageElement.prototype, "complete", {
			get: () => false,
			configurable: true,
		});
		try {
			render("", false);
			expect(shimmering()).toBe(true);
			await act(async () => {});
			expect(shimmering()).toBe(true);

			const image = poster();
			if (!image) throw new Error("no poster rendered");
			Object.defineProperty(image, "complete", {
				value: true,
				configurable: true,
			});
			act(() => image.dispatchEvent(new Event("load")));

			expect(shimmering()).toBe(false);
		} finally {
			if (complete)
				Object.defineProperty(HTMLImageElement.prototype, "complete", complete);
		}
	});
});
