// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AudioPlayer } from "../audio-player";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast-error", () => ({ toastError }));
vi.mock("@/lib/components/waveform-bars", () => ({
	WaveformBars: () => null,
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	toastError.mockClear();
	root = createRoot(container);
});

afterEach(() => act(() => root.unmount()));

const find = <T extends HTMLElement>(selector: string) => {
	const found = container.querySelector<T>(selector);
	if (!found) throw new Error(`nothing matches ${selector}`);
	return found;
};
const slider = () => find('[role="slider"]');
const button = () => find("button");

function render(volume?: number) {
	act(() =>
		root.render(
			<TooltipProvider>
				<AudioPlayer src="https://audio/a.mp3" volume={volume} />
			</TooltipProvider>,
		),
	);
	return find<HTMLAudioElement>("audio");
}

const fire = (audio: HTMLAudioElement, event: string) =>
	act(() => audio.dispatchEvent(new Event(event)));

function renderLoaded(duration: number) {
	const audio = render();
	Object.defineProperty(audio, "duration", { value: duration });
	fire(audio, "durationchange");
	return audio;
}

function playTo(audio: HTMLAudioElement, time: number) {
	audio.currentTime = time;
	fire(audio, "timeupdate");
}

describe("AudioPlayer", () => {
	it("cannot play or seek until the audio has loaded", () => {
		const audio = render();
		expect(button().getAttribute("aria-disabled")).toBe("true");
		expect(slider().getAttribute("aria-disabled")).toBe("true");

		Object.defineProperty(audio, "duration", { value: 12 });
		fire(audio, "durationchange");

		expect(button().getAttribute("aria-disabled")).not.toBe("true");
		expect(slider().hasAttribute("aria-disabled")).toBe(false);
	});

	it("knows the length of audio that loaded before it mounted", () => {
		const duration = vi
			.spyOn(HTMLMediaElement.prototype, "duration", "get")
			.mockReturnValue(12);

		render();

		expect(container.textContent).toContain("0:00/0:12");
		duration.mockRestore();
	});

	it("plays and pauses from its button", async () => {
		const audio = renderLoaded(12);

		await click("button");
		expect(audio.paused).toBe(false);
		expect(button().getAttribute("aria-label")).toBe("Pause");

		await click("button");
		expect(audio.paused).toBe(true);
		expect(button().getAttribute("aria-label")).toBe("Play");
	});

	it("shows the playback time over the clip's length, on the label and the slider", () => {
		playTo(renderLoaded(12), 3);

		expect(container.textContent).toContain("0:03/0:12");
		expect(slider().getAttribute("aria-valuenow")).toBe("25");
	});

	it("moves the audio, the label and the slider together on a seek", () => {
		const audio = renderLoaded(20);

		act(() => {
			slider().dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
			);
		});

		expect(audio.currentTime).toBe(5);
		expect(container.textContent).toContain("0:05/0:20");
		expect(slider().getAttribute("aria-valuenow")).toBe("25");
	});

	it("rewinds to the start when the clip finishes", () => {
		const audio = renderLoaded(12);
		playTo(audio, 12);

		fire(audio, "ended");

		expect(audio.currentTime).toBe(0);
		expect(container.textContent).toContain("0:00/0:12");
		expect(slider().getAttribute("aria-valuenow")).toBe("0");
	});

	it("plays at the gain it is given, and follows a change", () => {
		const audio = render(0.3);
		expect(audio.volume).toBe(0.3);

		expect(render(0.7)).toBe(audio);
		expect(audio.volume).toBe(0.7);
	});

	it("plays at full gain when given none", () => {
		expect(render().volume).toBe(1);
	});

	it("stops and says so when its audio fails mid-play", async () => {
		const audio = renderLoaded(12);
		await click("button");

		fire(audio, "error");

		expect(audio.paused).toBe(true);
		expect(button().getAttribute("aria-label")).toBe("Play");
		expect(toastError).toHaveBeenCalledWith(
			"the file stopped loading",
			"Could not play audio",
		);
	});

	it("stays quiet when its audio fails before anyone plays it", () => {
		fire(render(), "error");

		expect(toastError).not.toHaveBeenCalled();
	});
});
