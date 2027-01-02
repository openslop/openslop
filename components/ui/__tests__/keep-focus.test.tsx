// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { keepFocus } from "../keep-focus";

it.each([
	[
		"leaves the caret in a prompt",
		<div key="field" contentEditable tabIndex={0} />,
		true,
	],
	["leaves the caret in a textarea", <textarea key="field" />, true],
	["lets an input lose focus, so it saves", <input key="field" />, false],
])("%s", (_, field, kept) => {
	const container = document.createElement("div");
	document.body.append(container);
	const root = createRoot(container);
	act(() =>
		root.render(
			<>
				{field}
				<button type="button" onMouseDown={keepFocus} />
			</>,
		),
	);
	container.querySelector<HTMLElement>(":first-child")?.focus();

	const press = new MouseEvent("mousedown", {
		bubbles: true,
		cancelable: true,
	});
	act(() => container.querySelector("button")?.dispatchEvent(press));

	expect(press.defaultPrevented).toBe(kept);
	act(() => root.unmount());
	container.remove();
});
