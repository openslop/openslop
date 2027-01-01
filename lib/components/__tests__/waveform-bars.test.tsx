// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Waveform } from "../waveform";

const loadPeaks = vi.hoisted(() => vi.fn());
vi.mock("../peaks", async (original) => ({
	...(await original<typeof import("../peaks")>()),
	loadPeaks,
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

const mount = () => {
	root = createRoot(container);
	return root;
};
const bars = () =>
	container.querySelectorAll('[role="slider"] [style*="mask"]');
const skeleton = () => container.querySelector('[data-slot="skeleton"]');

const waveform = (src: string) => (
	<Waveform src={src} currentTime={0} duration={20} onSeek={() => {}} />
);

const render = (src: string) =>
	act(async () => {
		root.render(waveform(src));
		await vi.dynamicImportSettled();
	});

beforeEach(mount);
afterEach(() => act(() => root.unmount()));

describe("Waveform bars", () => {
	it("show a skeleton while the audio decodes, then the bars", async () => {
		const decode = Promise.withResolvers<number[]>();
		loadPeaks.mockReturnValue(decode.promise);

		await render("https://audio/a.mp3");
		await vi.waitFor(() => expect(loadPeaks).toHaveBeenCalled());
		expect(skeleton()).not.toBeNull();
		expect(bars()).toHaveLength(0);

		await act(async () => decode.resolve([0.5, 1]));
		await vi.waitFor(() => expect(bars()).toHaveLength(2));
		expect(skeleton()).toBeNull();
	});

	it("draw on the first render of a source that is already decoded", async () => {
		loadPeaks.mockReturnValue(Promise.resolve([0.5, 1]));
		await render("https://audio/a.mp3");
		act(() => root.unmount());

		act(() => mount().render(waveform("https://audio/a.mp3")));

		expect(skeleton()).toBeNull();
		expect(bars()).toHaveLength(2);
	});

	it("leave the slider usable when the audio fails to decode", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const failed = Promise.reject(new Error("no audio"));
		failed.catch(() => {});
		loadPeaks.mockReturnValue(failed);

		await render("https://audio/a.mp3");

		expect(skeleton()).toBeNull();
		expect(bars()).toHaveLength(0);
		expect(container.querySelector('[role="slider"]')).not.toBeNull();
	});

	it("draw the next source after one that failed to decode", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const failed = Promise.reject(new Error("no audio"));
		failed.catch(() => {});
		loadPeaks.mockReturnValueOnce(failed);
		await render("https://audio/broken.mp3");
		expect(bars()).toHaveLength(0);

		loadPeaks.mockReturnValue(Promise.resolve([0.5, 1]));
		await render("https://audio/a.mp3");

		expect(bars()).toHaveLength(2);
	});

	it("ask for a source that fails to load once, not in a loop", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const fetch = vi.fn(async () => new Response(null, { status: 404 }));
		vi.stubGlobal("fetch", fetch);
		const peaks = await vi.importActual<typeof import("../peaks")>("../peaks");
		loadPeaks.mockImplementation(peaks.loadPeaks);

		await render("https://audio/missing.mp3");

		await vi.waitFor(() => expect(skeleton()).toBeNull());
		expect(fetch).toHaveBeenCalledOnce();
	});
});
