// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { type } from "@/app/components/canvas/__tests__/_mount";
import { TextAreaField } from "../fields";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
const write = vi.fn();
const render = (value: string) =>
	act(() =>
		root.render(<TextAreaField label="Look" value={value} onChange={write} />),
	);
const field = () => {
	const textarea = container.querySelector("textarea");
	if (!textarea) throw new Error("no textarea");
	return textarea;
};

afterEach(() => act(() => root.render(null)));

describe("TextAreaField", () => {
	it("labels its textarea and shows the value", () => {
		const html = renderToStaticMarkup(
			<TextAreaField
				label="Appearance"
				value="tall"
				onChange={write}
				placeholder="Describe the look"
			/>,
		);
		expect(html).toContain("Appearance");
		expect(html).toContain('placeholder="Describe the look"');
		expect(html).toContain(">tall</textarea>");
	});

	it("keeps what was typed while the canvas has yet to publish it, then follows an outside change", async () => {
		await render("tall");

		await type(field(), "tall and thin");

		expect(write).toHaveBeenLastCalledWith("tall and thin");
		expect(field().value).toBe("tall and thin");

		await render("short");

		expect(field().value).toBe("short");
	});

	it("holds its text read-only under a lock, and is editable again once the lock is gone", async () => {
		const renderWithLock = (lock?: string) =>
			act(() =>
				root.render(
					<TextAreaField
						label="Look"
						value="tall"
						onChange={write}
						lock={lock}
					/>,
				),
			);

		await renderWithLock("Unlock");

		expect(field().readOnly).toBe(true);
		expect(container.textContent).toContain("Unlock");

		await renderWithLock();

		expect(field().readOnly).toBe(false);
		expect(container.textContent).not.toContain("Unlock");
	});
});
