// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Waveform, type WaveformProps } from "../waveform";

// happy-dom leaves out the standard readyState constants.
Object.assign(HTMLMediaElement, { HAVE_NOTHING: 0, HAVE_METADATA: 1 });

const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast-error", () => ({ toastError }));

vi.mock("../waveform-bars", () => ({ WaveformBars: () => null }));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
});

function render(props: Omit<WaveformProps, "src"> = {}) {
	act(() => root.render(<Waveform src="https://audio/a.mp3" {...props} />));
	const slider = container.querySelector<HTMLElement>('[role="slider"]');
	const audio = container.querySelector("audio");
	if (!slider || !audio) throw new Error("no waveform rendered");
	return { slider, audio };
}

function load(audio: HTMLAudioElement, duration: number) {
	let currentTime = 0;
	Object.defineProperties(audio, {
		readyState: { value: HTMLMediaElement.HAVE_METADATA, configurable: true },
		duration: { value: duration, configurable: true },
		currentTime: {
			get: () => currentTime,
			set: (time: number) => {
				currentTime = time;
			},
			configurable: true,
		},
	});
	act(() => audio.dispatchEvent(new Event("loadedmetadata")));
}

const press = (slider: HTMLElement, key: string) => {
	const event = new KeyboardEvent("keydown", {
		key,
		bubbles: true,
		cancelable: true,
	});
	act(() => {
		slider.dispatchEvent(event);
	});
	return event;
};

describe("Waveform", () => {
	it("stays out of the tab order until the audio has loaded", () => {
		const { slider } = render();

		expect(slider.tabIndex).toBe(-1);
		expect(slider.getAttribute("aria-disabled")).toBe("true");
	});

	it("is a named slider in the tab order that reports its position once loaded", () => {
		const { slider, audio } = render();
		load(audio, 20);

		expect(slider.tabIndex).toBe(0);
		expect(slider.hasAttribute("aria-disabled")).toBe(false);
		expect(slider.getAttribute("aria-label")).toBe("Seek");
		expect(slider.getAttribute("aria-valuenow")).toBe("0");
	});

	it("seeks five seconds on an arrow key", () => {
		const { slider, audio } = render();
		load(audio, 20);

		expect(press(slider, "ArrowRight").defaultPrevented).toBe(true);
		expect(audio.currentTime).toBe(5);
		expect(slider.getAttribute("aria-valuenow")).toBe("25");
	});

	it("leaves a key it does not own to the browser", () => {
		const { slider, audio } = render();
		load(audio, 20);

		expect(press(slider, "Tab").defaultPrevented).toBe(false);
		expect(audio.currentTime).toBe(0);
	});

	it("follows playback as the audio reports time", () => {
		const { slider, audio } = render();
		load(audio, 20);

		audio.currentTime = 10;
		act(() => audio.dispatchEvent(new Event("timeupdate")));

		expect(slider.getAttribute("aria-valuenow")).toBe("50");
	});

	it("rewinds to the start when the audio finishes", () => {
		const onTimeUpdate = vi.fn();
		const onFinish = vi.fn();
		const { slider, audio } = render({ onTimeUpdate, onFinish });
		load(audio, 20);
		audio.currentTime = 20;
		act(() => audio.dispatchEvent(new Event("timeupdate")));

		act(() => audio.dispatchEvent(new Event("ended")));

		expect(audio.currentTime).toBe(0);
		expect(slider.getAttribute("aria-valuenow")).toBe("0");
		expect(onTimeUpdate).toHaveBeenLastCalledWith(0, 20);
		expect(onFinish).toHaveBeenCalledOnce();
	});

	it("plays at the gain it is given", () => {
		const { audio } = render({ volume: 0.3 });

		expect(audio.volume).toBe(0.3);
	});

	it("follows a gain change while it plays", () => {
		const { audio: playing } = render({ volume: 0.3 });

		render({ volume: 0.7 });

		expect(container.querySelector("audio")).toBe(playing);
		expect(playing.volume).toBe(0.7);
	});

	it("stops and says so when its audio fails mid-play", async () => {
		const onPause = vi.fn();
		const { audio } = render({ onPause });
		load(audio, 20);
		await act(() => audio.play());

		act(() => audio.dispatchEvent(new Event("error")));

		expect(audio.paused).toBe(true);
		expect(onPause).toHaveBeenCalledOnce();
		expect(toastError).toHaveBeenCalledWith(
			"the file stopped loading",
			"Could not play audio",
		);
	});

	it("stays quiet when its audio fails before anyone plays it", () => {
		const { audio } = render();

		act(() => audio.dispatchEvent(new Event("error")));

		expect(toastError).not.toHaveBeenCalled();
	});

	it("plays at full gain when given none", () => {
		const { audio } = render();

		expect(audio.volume).toBe(1);
	});
});
