// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { StepFrame } from "../step-frame";

const onNext = vi.fn();

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

function pressEnter(isComposing: boolean) {
	const input = container.querySelector("input");
	if (!input) throw new Error("No input");
	act(() => {
		input.dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Enter",
				isComposing,
				bubbles: true,
			}),
		);
	});
}

beforeEach(() => {
	onNext.mockReset();
	root = createRoot(container);
	act(() =>
		root.render(
			<StepFrame
				nav={{ index: 0, count: 2, onNext }}
				title="Your studio"
				subtitle="So we can configure your workspace."
			>
				<input aria-label="Studio name" />
			</StepFrame>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

describe("StepFrame", () => {
	it("moves on when Enter is pressed in a field", () => {
		pressEnter(false);

		expect(onNext).toHaveBeenCalledOnce();
	});

	it("stays while Enter confirms an input method's word", () => {
		pressEnter(true);

		expect(onNext).not.toHaveBeenCalled();
	});
});
