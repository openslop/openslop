// @vitest-environment happy-dom

import { describe, expect, it } from "vitest";
import { isSurfaceClick } from "../surface-click";

const mount = (innerHtml: string) => {
	const surface = document.createElement("div");
	surface.innerHTML = innerHtml;
	document.body.replaceChildren(surface);
	const target = surface.querySelector("#target") ?? surface;
	return { surface, target };
};

describe("isSurfaceClick", () => {
	it("takes a click on the surface and on what it shows", () => {
		const { surface, target } = mount(`<img id="target" />`);

		expect(isSurfaceClick(surface, surface)).toBe(true);
		expect(isSurfaceClick(surface, target)).toBe(true);
	});

	it("leaves a button its own click, wherever in it the click lands", () => {
		const { surface, target } = mount(
			`<button><svg id="target"></svg></button>`,
		);

		expect(isSurfaceClick(surface, target)).toBe(false);
	});

	it("leaves a slider, like the audio waveform, its own click", () => {
		const { surface, target } = mount(
			`<div role="slider"><span id="target"></span></div>`,
		);

		expect(isSurfaceClick(surface, target)).toBe(false);
	});

	it.each([
		`<div role="spinbutton"><span id="target"></span></div>`,
		`<input id="target" />`,
	])("leaves a number field, dragged or typed into, its own click", (html) => {
		const { surface, target } = mount(html);

		expect(isSurfaceClick(surface, target)).toBe(false);
	});

	it("leaves a label its own click, which goes to its control", () => {
		const { surface, target } = mount(
			`<label><span id="target"></span></label>`,
		);

		expect(isSurfaceClick(surface, target)).toBe(false);
	});

	it("ignores a click that reaches the surface only through a portal", () => {
		const { surface } = mount("");
		const popover = document.createElement("div");
		document.body.append(popover);

		expect(isSurfaceClick(surface, popover)).toBe(false);
	});
});
