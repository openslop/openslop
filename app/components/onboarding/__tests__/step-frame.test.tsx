// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { StepFrame } from "../step-frame";

const onNext = vi.fn();

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

function pressEnter(selector: string, isComposing = false) {
	const target = container.querySelector(selector);
	if (!target) throw new Error(`nothing matches ${selector}`);
	act(() => {
		target.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Enter",
				isComposing,
				bubbles: true,
			}),
		);
	});
}

beforeEach(() => {
	root = createRoot(container);
	act(() =>
		root.render(
			<StepFrame
				nav={{ index: 0, count: 2, onNext }}
				title="Your studio"
				subtitle="So we can configure your workspace."
			>
				<input aria-label="Studio name" />
				<button type="button" aria-pressed={false}>
					2–10
				</button>
			</StepFrame>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

describe("StepFrame", () => {
	it("moves on when Enter is pressed in a field", () => {
		pressEnter("input");

		expect(onNext).toHaveBeenCalledOnce();
	});

	it("leaves Enter to the button it is pressed on", () => {
		pressEnter("button[aria-pressed]");

		expect(onNext).not.toHaveBeenCalled();
	});

	it("stays while Enter confirms an input method's word", () => {
		pressEnter("input", true);

		expect(onNext).not.toHaveBeenCalled();
	});
});
