// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "../dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "../dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => act(() => root.unmount()));

const list = <p id="list">A long list</p>;

it.each<[string, ReactNode]>([
	[
		"menu",
		<DropdownMenu key="menu" open modal={false}>
			<DropdownMenuTrigger>Language</DropdownMenuTrigger>
			<DropdownMenuContent>{list}</DropdownMenuContent>
		</DropdownMenu>,
	],
	[
		"popover",
		<Popover key="popover" open>
			<PopoverTrigger>History</PopoverTrigger>
			<PopoverContent aria-label="History">{list}</PopoverContent>
		</Popover>,
	],
])("lets a %s opened from a dialog scroll", (_, opened) => {
	act(() =>
		root.render(
			<Dialog open>
				<DialogContent aria-describedby={undefined}>
					<DialogTitle>Ada</DialogTitle>
					{opened}
				</DialogContent>
			</Dialog>,
		),
	);

	for (const type of ["wheel", "touchmove"]) {
		const event = new Event(type, { bubbles: true, cancelable: true });
		document.getElementById("list")?.dispatchEvent(event);
		expect(event.defaultPrevented).toBe(false);
	}
});
