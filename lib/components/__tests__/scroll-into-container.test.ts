// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { scrollIntoContainer, scrollTopFor } from "../scroll-into-container";

const extent = (top: number, height: number) => ({ top, height });

describe("scrollTopFor", () => {
	it("centers a node that sits above the current viewport", () => {
		expect(scrollTopFor(extent(100, 500), extent(-300, 100), 800)).toBe(200);
	});

	it("never scrolls past the top of the container", () => {
		expect(scrollTopFor(extent(100, 500), extent(120, 40), 0)).toBe(0);
	});
});

describe("scrollIntoContainer", () => {
	afterEach(() => document.body.replaceChildren());

	function scrolledBehavior(reducedMotion: boolean) {
		vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
		const container = document.body.appendChild(document.createElement("div"));
		container.style.overflowY = "auto";
		const scrollTo = vi.spyOn(container, "scrollTo");
		scrollIntoContainer(container.appendChild(document.createElement("div")));
		return scrollTo.mock.calls[0]?.[0];
	}

	it("scrolls the container the user can scroll, past one that hides its overflow", () => {
		vi.stubGlobal("matchMedia", () => ({ matches: false }));
		const scroller = document.body.appendChild(document.createElement("div"));
		scroller.style.overflowY = "auto";
		const card = scroller.appendChild(document.createElement("div"));
		card.style.overflowY = "hidden";
		const scrollTo = vi.spyOn(scroller, "scrollTo");

		scrollIntoContainer(card.appendChild(document.createElement("div")));

		expect(scrollTo).toHaveBeenCalledOnce();
	});

	it("scrolls smoothly by default", () => {
		expect(scrolledBehavior(false)).toMatchObject({ behavior: "smooth" });
	});

	it("jumps when the user prefers reduced motion", () => {
		expect(scrolledBehavior(true)).toMatchObject({ behavior: "auto" });
	});
});
