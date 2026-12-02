// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { VideoPoster } from "../video-poster";

const posters = vi.hoisted(() => ({
	fail: false,
	pending: new Map<string, (jpeg: Blob) => void>(),
}));

vi.mock("@/lib/connectors/video/capture-frames", () => ({
	videoPoster: (src: string, sec: number) =>
		posters.fail
			? Promise.reject(new Error("no WebCodecs"))
			: new Promise<Blob>((resolve) =>
					posters.pending.set(`${sec}@${src}`, resolve),
				),
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
const revoked: string[] = [];

beforeEach(() => {
	posters.fail = false;
	posters.pending.clear();
	revoked.length = 0;
	vi.spyOn(URL, "revokeObjectURL").mockImplementation((url) => {
		revoked.push(url);
	});
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
	vi.restoreAllMocks();
});

const show = (src: string, atSec: number) =>
	act(() => root.render(<VideoPoster src={src} atSec={atSec} alt="Clip" />));

async function decode(key: string) {
	const resolve = posters.pending.get(key);
	if (!resolve) throw new Error(`no decode asked for ${key}`);
	await act(async () => resolve(new Blob([key], { type: "image/jpeg" })));
}

const image = () => container.querySelector("img");

describe("VideoPoster", () => {
	it("shows nothing while decoding, then the still, never a video", async () => {
		show("https://vid/a.mp4", 3);
		expect(container.innerHTML).toBe("");

		await decode("3@https://vid/a.mp4");

		expect(container.querySelector("video")).toBeNull();
		expect(image()?.getAttribute("alt")).toBe("Clip");
		expect(image()?.getAttribute("src")).toMatch(/^blob:/);
	});

	it("drops the still of the old time when the time changes, and releases it", async () => {
		show("https://vid/a.mp4", 3);
		await decode("3@https://vid/a.mp4");
		const old = image()?.getAttribute("src");

		show("https://vid/a.mp4", 7);
		expect(image()).toBeNull();
		expect(revoked).toEqual([old]);

		await decode("7@https://vid/a.mp4");
		expect(image()?.getAttribute("src")).not.toBe(old);
	});

	it("ignores a decode that finishes after it was unmounted", async () => {
		show("https://vid/a.mp4", 3);
		act(() => root.unmount());
		root = createRoot(container);
		await decode("3@https://vid/a.mp4");
		expect(container.innerHTML).toBe("");
		expect(revoked).toEqual([]);
	});

	it("falls back to a video at the same time when the still cannot be decoded", async () => {
		posters.fail = true;
		show("https://vid/a.mp4", 3);
		await act(async () => {});

		const video = container.querySelector("video");
		expect(video?.getAttribute("src")).toBe("https://vid/a.mp4#t=3");
		expect(video?.getAttribute("aria-label")).toBe("Clip");
		expect(video?.getAttribute("preload")).toBe("metadata");
	});
});
