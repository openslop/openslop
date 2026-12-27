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

it("scrolls over an open dialog", async () => {
	const root = createRoot(document.createElement("div"));
	await act(async () =>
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

	const wheel = new WheelEvent("wheel", {
		deltaY: 100,
		bubbles: true,
		cancelable: true,
	});
	document.querySelector('[role="menuitem"]')?.dispatchEvent(wheel);

	expect(document.querySelector('[role="menuitem"]')).not.toBeNull();
	expect(wheel.defaultPrevented).toBe(false);
	act(() => root.unmount());
});
