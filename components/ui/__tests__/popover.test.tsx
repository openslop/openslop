// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "../dialog";
import { Popover, PopoverContent, PopoverHeader } from "../popover";

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
const onOpenChange = vi.fn();

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
});

describe("PopoverHeader", () => {
	beforeEach(() => {
		act(() =>
			root.render(
				<Popover open onOpenChange={onOpenChange}>
					<PopoverContent>
						<PopoverHeader title="Export" />
					</PopoverContent>
				</Popover>,
			),
		);
	});

	it("closes the popover from its Close button", () => {
		const close = document.body.querySelector<HTMLButtonElement>(
			'button[aria-label="Close"]',
		);
		if (!close) throw new Error("no Close button");
		act(() => close.click());
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});

it.each(["wheel", "touchmove"])("scrolls over an open dialog: %s", (type) => {
	act(() =>
		root.render(
			<Dialog open>
				<DialogContent>
					<DialogTitle>Asset</DialogTitle>
					<DialogDescription>Pick a version.</DialogDescription>
					<Popover open>
						<PopoverContent>
							<ul aria-label="Versions" />
						</PopoverContent>
					</Popover>
				</DialogContent>
			</Dialog>,
		),
	);
	const list = document.querySelector('[aria-label="Versions"]');
	if (!list) throw new Error("no list");
	const scroll = Object.assign(
		new Event(type, { bubbles: true, cancelable: true }),
		{ changedTouches: [{ clientX: 0, clientY: 0 }] },
	);

	act(() => list.dispatchEvent(scroll));

	expect(scroll.defaultPrevented).toBe(false);
});
