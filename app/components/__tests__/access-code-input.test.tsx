// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import AccessCodeInput from "../access-code-input";
import { click, type } from "../canvas/__tests__/_mount";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
	act(() => root.render(<AccessCodeInput />));
});

afterEach(() => {
	act(() => root.unmount());
});

describe("AccessCodeInput", () => {
	it("announces that a full code is being checked", async () => {
		vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise(() => {}));
		const status = container.querySelector('[role="status"]');
		expect(status?.textContent).toBe("");

		for (const cell of container.querySelectorAll("input"))
			await type(cell, "A");

		expect(status?.textContent).not.toBe("");
	});

	it("announces an incomplete code and marks the cells invalid", async () => {
		await click("button");

		const alert = container.querySelector('[role="alert"]');
		expect(alert?.textContent).toMatch(/^Enter all \d+ characters/);
		expect(
			container
				.querySelector('[role="group"]')
				?.getAttribute("aria-describedby"),
		).toBe(alert?.id);
		expect(
			container
				.querySelector('[aria-label="Code character 1"]')
				?.getAttribute("aria-invalid"),
		).toBe("true");
	});

	it("takes the user on to signup once the code is accepted", async () => {
		vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) =>
			init?.body === JSON.stringify({ code: "AAAAAA" })
				? Response.json({ redirect: "/signup" })
				: Response.json({ error: "Invalid access code" }, { status: 401 }),
		);

		for (const cell of container.querySelectorAll("input"))
			await type(cell, "a");

		expect(push).toHaveBeenCalledExactlyOnceWith("/signup");
	});

	it("starts over from an empty first cell after a wrong code", async () => {
		vi.spyOn(globalThis, "fetch").mockResolvedValue(
			Response.json({ error: "Invalid access code" }, { status: 403 }),
		);
		const cells = container.querySelectorAll("input");

		for (const cell of cells) await type(cell, "A");

		expect(container.querySelector('[role="alert"]')).not.toBeNull();
		expect(document.activeElement).toBe(cells[0]);
		expect(Array.from(cells, (cell) => cell.value).join("")).toBe("");
	});

	it("fills every cell from a code pasted into a later cell", () => {
		vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise(() => {}));
		const cells = container.querySelectorAll("input");

		const paste = new Event("paste", { bubbles: true, cancelable: true });
		Object.assign(paste, { clipboardData: { getData: () => "abc123" } });
		act(() => {
			cells[3].dispatchEvent(paste);
		});

		expect(Array.from(cells, (cell) => cell.value).join("")).toBe("ABC123");
	});

	it("sends one request when a code is pasted while it validates", async () => {
		const fetch = vi
			.spyOn(globalThis, "fetch")
			.mockReturnValue(new Promise(() => {}));
		const cells = container.querySelectorAll("input");
		for (const cell of cells) await type(cell, "A");

		const paste = new Event("paste", { bubbles: true, cancelable: true });
		Object.assign(paste, { clipboardData: { getData: () => "BBBBBB" } });
		act(() => {
			cells[0].dispatchEvent(paste);
		});

		expect(fetch).toHaveBeenCalledTimes(1);
	});
});
