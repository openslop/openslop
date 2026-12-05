// @vitest-environment happy-dom

import { describe, expect, it } from "vitest";
import { isSeekClick } from "../elements/seek-click";

const mountCard = (innerHtml: string): HTMLElement => {
	document.body.innerHTML = `<div id="card">${innerHtml}</div>`;
	return document.getElementById("card") as HTMLElement;
};

describe("isSeekClick", () => {
	it("seeks for a click on the card's own surface", () => {
		const card = mountCard(`<div id="tile">Preview</div>`);

		expect(isSeekClick(card.querySelector("#tile"), card)).toBe(true);
	});

	it("leaves a button on the card alone", () => {
		const card = mountCard(`<button id="more">More</button>`);

		expect(isSeekClick(card.querySelector("#more"), card)).toBe(false);
	});

	it("leaves a slider on the card, like the audio waveform, alone", () => {
		const card = mountCard(
			`<div role="slider"><span id="bar">Bar</span></div>`,
		);

		expect(isSeekClick(card.querySelector("#bar"), card)).toBe(false);
	});

	it("leaves the prompt alone so its caret stays put", () => {
		const card = mountCard(
			`<div data-element-input><span id="text">A cat</span></div>`,
		);

		expect(isSeekClick(card.querySelector("#text"), card)).toBe(false);
	});

	it("ignores a click that reaches the card only through a portal", () => {
		const card = mountCard("");
		const popover = document.createElement("div");
		popover.innerHTML = `<button id="delete">Delete</button>`;
		document.body.append(popover);

		expect(isSeekClick(popover.querySelector("#delete"), card)).toBe(false);
	});

	it("ignores a click with no target", () => {
		const card = mountCard("");

		expect(isSeekClick(null, card)).toBe(false);
	});
});
