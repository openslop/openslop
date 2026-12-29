// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ImageWithShimmer } from "../image-with-shimmer";

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

function render(src: string) {
	act(() =>
		root.render(<ImageWithShimmer src={src} alt="" fill unoptimized />),
	);
}

// next/image reports a load only after the image decodes, a microtask later.
async function fire(type: "load" | "error") {
	const image = container.querySelector("img");
	if (!image) throw new Error("no image rendered");
	await act(async () => image.dispatchEvent(new Event(type)));
}

const shimmering = () =>
	container.querySelector('[data-slot="skeleton"]') !== null;

beforeEach(() => {
	// happy-dom calls every image complete, which next/image takes for a load.
	vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(
		false,
	);
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
});

describe("ImageWithShimmer", () => {
	it.each(["load", "error"] as const)(
		"stops shimmering once the image settles with %s",
		async (settle) => {
			render("https://img/a.png");
			expect(shimmering()).toBe(true);

			await fire(settle);

			expect(shimmering()).toBe(false);
		},
	);

	it("shimmers again while a new source loads", async () => {
		render("https://img/a.png");
		await fire("load");

		render("https://img/b.png");
		expect(shimmering()).toBe(true);

		await fire("load");
		expect(shimmering()).toBe(false);
	});
});
