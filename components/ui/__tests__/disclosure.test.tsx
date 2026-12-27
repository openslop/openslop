// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Disclosure } from "../disclosure";

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
	act(() => root.render(<Disclosure label="Details">The body</Disclosure>));
});

afterEach(() => {
	act(() => root.unmount());
});

function toggle() {
	const button = container.querySelector("button");
	if (!button) throw new Error("no toggle");
	return button;
}

describe("Disclosure", () => {
	it("leads with the label, the chevron after it", () => {
		expect(toggle().firstElementChild?.textContent).toBe("Details");
	});

	it("points at no body while closed", () => {
		expect(toggle().getAttribute("aria-expanded")).toBe("false");
		expect(toggle().hasAttribute("aria-controls")).toBe(false);
	});

	it("points at the body it shows once open", () => {
		act(() => toggle().click());

		const id = toggle().getAttribute("aria-controls");
		if (!id) throw new Error("no aria-controls");
		expect(document.getElementById(id)?.textContent).toBe("The body");
	});
});
