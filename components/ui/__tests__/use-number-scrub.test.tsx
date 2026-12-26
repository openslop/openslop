// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNumberScrub, type NumberScrubOptions } from "../use-number-scrub";

type Callbacks = Pick<NumberScrubOptions, "onChange" | "onCommit">;

function Harness(callbacks: Callbacks) {
	const { editing, inputProps, scrubProps } = useNumberScrub({
		value: 400,
		min: 100,
		max: 6400,
		step: 25,
		resetValue: 100,
		...callbacks,
	});
	return (
		<>
			{editing ? (
				<input {...inputProps} />
			) : (
				<div {...scrubProps} tabIndex={0} />
			)}
			<button type="button">next</button>
		</>
	);
}

let root: Root | undefined;

afterEach(() => {
	act(() => root?.unmount());
	document.body.replaceChildren();
});

function mount(
	onChange: Callbacks["onChange"],
	onCommit?: Callbacks["onCommit"],
) {
	const container = document.createElement("div");
	document.body.append(container);
	const created = createRoot(container);
	root = created;
	act(() =>
		created.render(<Harness onChange={onChange} onCommit={onCommit} />),
	);
	return container;
}

function spinbuttonIn(container: HTMLElement) {
	return container.querySelector<HTMLElement>('[role="spinbutton"]');
}

function openInput(container: HTMLElement) {
	const spinbutton = spinbuttonIn(container);
	act(() => {
		spinbutton?.focus();
		spinbutton?.dispatchEvent(
			new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
		);
	});
	const input = container.querySelector("input");
	if (!input) throw new Error("the input did not open");
	return input;
}

function type(input: HTMLInputElement, text: string) {
	act(() => {
		Object.getOwnPropertyDescriptor(
			HTMLInputElement.prototype,
			"value",
		)?.set?.call(input, text);
		input.dispatchEvent(new Event("input", { bubbles: true }));
	});
}

function press(input: HTMLInputElement, key: string) {
	act(() => {
		input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
	});
}

describe("useNumberScrub", () => {
	it("steps the value one step per arrow key", () => {
		const onChange = vi.fn();
		const spinbutton = spinbuttonIn(mount(onChange));

		act(() => {
			spinbutton?.dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
			);
			spinbutton?.dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
			);
		});

		expect(onChange.mock.calls).toEqual([[425], [375]]);
	});

	it("scrubs the value by dragging across it, without opening the input", () => {
		const onChange = vi.fn();
		const container = mount(onChange);
		const spinbutton = spinbuttonIn(container);
		const pointer = (type: string, clientX: number) =>
			spinbutton?.dispatchEvent(
				new PointerEvent(type, { clientX, bubbles: true }),
			);

		act(() => {
			pointer("pointerdown", 0);
			pointer("pointermove", 30);
			pointer("pointerup", 30);
		});

		expect(onChange.mock.lastCall?.[0]).toBeGreaterThan(400);
		expect(container.querySelector("input")).toBeNull();
	});

	it("commits a drag once, on release, at the value it ended on", () => {
		const onChange = vi.fn();
		const onCommit = vi.fn();
		const spinbutton = spinbuttonIn(mount(onChange, onCommit));
		const pointer = (type: string, clientX: number) =>
			spinbutton?.dispatchEvent(
				new PointerEvent(type, { clientX, bubbles: true }),
			);

		act(() => {
			pointer("pointerdown", 0);
			pointer("pointermove", 15);
			pointer("pointermove", 30);
		});
		expect(onCommit).not.toHaveBeenCalled();
		expect(spinbutton?.getAttribute("aria-valuenow")).toBe(
			String(onChange.mock.lastCall?.[0]),
		);

		act(() => pointer("pointerup", 30));

		expect(onCommit).toHaveBeenCalledOnce();
		expect(onCommit).toHaveBeenCalledWith(onChange.mock.lastCall?.[0]);
	});

	it("returns to resetValue on double-click and keeps focus on the value", () => {
		const onChange = vi.fn();
		const container = mount(onChange);
		const spinbutton = spinbuttonIn(container);
		act(() => {
			spinbutton?.dispatchEvent(
				new PointerEvent("pointerdown", { bubbles: true }),
			);
			spinbutton?.dispatchEvent(
				new PointerEvent("pointerup", { bubbles: true }),
			);
		});
		act(() => {
			container
				.querySelector("input")
				?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
		});
		expect(onChange).toHaveBeenCalledWith(100);
		expect(container.querySelector("input")).toBeNull();
		expect(document.activeElement).toBe(spinbuttonIn(container));
	});

	it("commits a typed value on Enter and keeps focus on the value", () => {
		const onChange = vi.fn();
		const container = mount(onChange);
		const input = openInput(container);
		expect(document.activeElement).toBe(input);

		type(input, "300");
		press(input, "Enter");

		expect(onChange).toHaveBeenCalledWith(300);
		expect(container.querySelector("input")).toBeNull();
		expect(document.activeElement).toBe(spinbuttonIn(container));
	});

	it("commits nothing when the value is closed unchanged", () => {
		const onChange = vi.fn();
		const onCommit = vi.fn();
		press(openInput(mount(onChange, onCommit)), "Enter");

		expect(onChange).not.toHaveBeenCalled();
		expect(onCommit).not.toHaveBeenCalled();
	});

	it("keeps a typed value inside its range", () => {
		const onChange = vi.fn();
		const input = openInput(mount(onChange));

		type(input, "9999");
		press(input, "Enter");

		expect(onChange).toHaveBeenCalledWith(6400);
	});

	it("drops a typed value on Escape and keeps focus on the value", () => {
		const onChange = vi.fn();
		const container = mount(onChange);
		const input = openInput(container);

		type(input, "300");
		press(input, "Escape");

		expect(onChange).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(spinbuttonIn(container));
	});

	it("commits on blur and leaves focus where it went", () => {
		const onChange = vi.fn();
		const container = mount(onChange);
		const input = openInput(container);
		const next = container.querySelector("button");

		type(input, "300");
		act(() => next?.focus());

		expect(onChange).toHaveBeenCalledWith(300);
		expect(container.querySelector("input")).toBeNull();
		expect(document.activeElement).toBe(next);
	});

	it("raises a typed value below its range to the minimum", () => {
		const onChange = vi.fn();
		const input = openInput(mount(onChange));

		type(input, "-50");
		press(input, "Enter");

		expect(onChange).toHaveBeenCalledWith(100);
	});

	it("keeps the value when the field is cleared and committed", () => {
		const onChange = vi.fn();
		const container = mount(onChange);
		const input = openInput(container);

		type(input, "");
		press(input, "Enter");

		expect(onChange).not.toHaveBeenCalled();
		expect(container.querySelector("input")).toBeNull();
	});
});
