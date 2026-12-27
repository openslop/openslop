// @vitest-environment happy-dom

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "../dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

function DialogFromPopover({ hidesButton }: { hidesButton: boolean }) {
	const [open, setOpen] = useState(false);
	const [buttonHidden, setButtonHidden] = useState(false);
	return (
		<>
			<Popover onOpenChange={(next) => setButtonHidden(hidesButton && !next)}>
				<div contentEditable suppressContentEditableWarning>
					{!buttonHidden && <PopoverTrigger>Art style</PopoverTrigger>}
				</div>
				<PopoverContent>
					<button type="button" onClick={() => setOpen(true)}>
						Edit
					</button>
				</PopoverContent>
			</Popover>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent aria-describedby={undefined}>
					<DialogTitle>Edit art style</DialogTitle>
					<button type="button" onClick={() => setOpen(false)}>
						Done
					</button>
				</DialogContent>
			</Dialog>
		</>
	);
}

const render = (hidesButton: boolean) =>
	act(async () => root.render(<DialogFromPopover hidesButton={hidesButton} />));

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => act(async () => root.unmount()));

const buttonNamed = (name: string) => {
	const button = [...document.querySelectorAll("button")].find(
		({ textContent }) => textContent === name,
	);
	if (!button) throw new Error(`no button "${name}"`);
	return button;
};

const press = async (name: string) => {
	await act(async () => {
		const button = buttonNamed(name);
		button.focus();
		button.click();
	});
	// Radix moves focus a tick after a dialog or popover unmounts.
	await act(() => new Promise((resolve) => setTimeout(resolve)));
};

it("returns focus to the popover's button when the popover closed under the dialog", async () => {
	await render(false);
	await press("Art style");
	await press("Edit");
	expect(document.querySelector("[data-slot=popover-content]")).toBeNull();
	await press("Done");

	expect(document.activeElement).toBe(buttonNamed("Art style"));
});

it("returns focus to the text field the popover's button was in when the button is gone too", async () => {
	await render(true);
	await press("Art style");
	await press("Edit");
	await press("Done");

	expect(document.activeElement).toBe(
		document.querySelector("[contenteditable]"),
	);
});
