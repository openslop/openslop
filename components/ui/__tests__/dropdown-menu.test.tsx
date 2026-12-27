// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "../dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "../dropdown-menu";

it.each(["wheel", "touchmove"])("scrolls over an open dialog: %s", (type) => {
	const root = createRoot(document.createElement("div"));
	act(() =>
		root.render(
			<Dialog open>
				<DialogContent>
					<DialogTitle>Voice</DialogTitle>
					<DialogDescription>Pick a language.</DialogDescription>
					<DropdownMenu open modal={false}>
						<DropdownMenuTrigger>Language</DropdownMenuTrigger>
						<DropdownMenuContent>
							<DropdownMenuItem>Korean</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</DialogContent>
			</Dialog>,
		),
	);
	const item = document.querySelector('[role="menuitem"]');
	if (!item) throw new Error("no menu item");
	const scroll = Object.assign(
		new Event(type, { bubbles: true, cancelable: true }),
		{ changedTouches: [{ clientX: 0, clientY: 0 }] },
	);

	act(() => item.dispatchEvent(scroll));

	expect(scroll.defaultPrevented).toBe(false);
	act(() => root.unmount());
});
