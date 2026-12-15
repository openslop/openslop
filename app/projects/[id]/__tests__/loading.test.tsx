// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Loading from "../loading";

const TOOLBAR_COLUMNS =
	"grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)]";

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
	act(() => root.render(<Loading />));
});

afterEach(() => {
	act(() => root.unmount());
	container.replaceChildren();
});

describe("editor loading skeleton toolbar", () => {
	it("uses the toolbar row of the editor, so nothing shifts on load", () => {
		const avatar = container.querySelector("div.size-8.rounded-full");
		const slot = avatar?.parentElement;
		const row = slot?.parentElement;
		expect(row?.className).toContain(TOOLBAR_COLUMNS);
		expect(row?.firstElementChild).toBe(slot);
		expect(row?.lastElementChild?.className).toContain("justify-self-end");
	});

	it("keeps no leftover spacer that would push the breadcrumb off center", () => {
		const row = container.querySelector("div.size-8.rounded-full")
			?.parentElement?.parentElement;
		expect(row?.querySelector('[aria-hidden="true"]')).toBeNull();
		expect(row?.children).toHaveLength(3);
	});
});
