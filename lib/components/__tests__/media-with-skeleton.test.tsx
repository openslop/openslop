// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { toastError } from "@/lib/toast-error";
import { MediaWithSkeleton } from "../media-with-skeleton";

vi.mock("@/lib/toast-error", () => ({ toastError: vi.fn() }));

// happy-dom leaves out the standard readyState constants.
Object.assign(HTMLMediaElement, { HAVE_NOTHING: 0, HAVE_METADATA: 1 });

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

function render(props: Partial<ComponentProps<typeof MediaWithSkeleton>> = {}) {
	root = createRoot(container);
	act(() =>
		root.render(
			<TooltipProvider>
				<MediaWithSkeleton
					outputKind="video"
					src="https://vid/a.mp4"
					alt=""
					{...props}
				/>
			</TooltipProvider>,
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

describe("MediaWithSkeleton video", () => {
	it("names the video with its alt text", () => {
		render({ alt: "Scene preview" });
		expect(video().getAttribute("aria-label")).toBe("Scene preview");
	});

	it("shimmers until the video has its metadata", () => {
		render();
		expect(shimmering()).toBe(true);

		settle(video(), { readyState: HTMLMediaElement.HAVE_METADATA });
		act(() => video().dispatchEvent(new Event("loadedmetadata")));

		expect(shimmering()).toBe(false);
	});

	it("plays and pauses from its button once it has loaded", () => {
		const button = () => container.querySelector("button");
		render({ videoControls: "play" });
		expect(button()).toBeNull();

		settle(video(), { readyState: HTMLMediaElement.HAVE_METADATA });
		act(() => video().dispatchEvent(new Event("loadedmetadata")));
		act(() => button()?.click());
		expect(video().paused).toBe(false);
		expect(button()?.getAttribute("aria-label")).toBe("Pause");

		act(() => button()?.click());
		expect(video().paused).toBe(true);
		expect(button()?.getAttribute("aria-label")).toBe("Play");
	});

	it("stops shimmering when the video fails to load", () => {
		render();

		settle(video(), { error: {} as MediaError });
		act(() => video().dispatchEvent(new Event("error")));

		expect(shimmering()).toBe(false);
	});

	it("stops and says so when the video fails mid-play", async () => {
		render({ videoControls: "native" });
		await act(async () => video().play());

		act(() => video().dispatchEvent(new Event("error")));

		expect(video().paused).toBe(true);
		expect(toastError).toHaveBeenCalledWith(
			"the file stopped loading",
			"Could not play video",
		);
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
