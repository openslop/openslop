// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Waveform } from "../waveform";

vi.mock("../waveform-bars", () => ({ WaveformBars: () => null }));

const container = document.body.appendChild(document.createElement("div"));
const onSeek = vi.fn();
let root: Root;

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => act(() => root.unmount()));

function render(currentTime: number, duration: number) {
	act(() =>
		root.render(
			<Waveform
				src="https://audio/a.mp3"
				currentTime={currentTime}
				duration={duration}
				onSeek={onSeek}
			/>,
		),
	);
	const slider = container.querySelector<HTMLElement>('[role="slider"]');
	if (!slider) throw new Error("no slider rendered");
	return slider;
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

function clickAt(slider: HTMLElement, clientX: number) {
	slider.getBoundingClientRect = () => new DOMRect(100, 0, 200, 40);
	act(() => {
		slider.dispatchEvent(new MouseEvent("click", { clientX, bubbles: true }));
	});
}

describe("Waveform", () => {
	it("stays out of the tab order and seeks nowhere until the audio has loaded", () => {
		const slider = render(0, 0);

		expect(slider.tabIndex).toBe(-1);
		expect(slider.getAttribute("aria-disabled")).toBe("true");

		clickAt(slider, 150);
		press(slider, "ArrowRight");
		expect(onSeek).not.toHaveBeenCalled();
	});

	it("is a named slider in the tab order that reports its position once loaded", () => {
		const slider = render(10, 20);

		expect(slider.tabIndex).toBe(0);
		expect(slider.hasAttribute("aria-disabled")).toBe(false);
		expect(slider.getAttribute("aria-label")).toBe("Seek");
		expect(slider.getAttribute("aria-valuenow")).toBe("50");
		expect(slider.getAttribute("aria-valuetext")).toBe("0:10 of 0:20");
	});

	it("seeks to where it is clicked", () => {
		clickAt(render(0, 20), 150);

		expect(onSeek).toHaveBeenCalledExactlyOnceWith(5);
	});

	it("seeks five seconds on an arrow key", () => {
		const event = press(render(10, 20), "ArrowRight");

		expect(event.defaultPrevented).toBe(true);
		expect(onSeek).toHaveBeenCalledExactlyOnceWith(15);
	});

	it("leaves a key it does not own to the browser", () => {
		const event = press(render(0, 20), "Tab");

		expect(event.defaultPrevented).toBe(false);
		expect(onSeek).not.toHaveBeenCalled();
	});
});
