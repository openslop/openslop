// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ConfirmDialog } from "../confirm-dialog";

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
const onClose = vi.fn();
const onConfirm = vi.fn();

beforeEach(() => {
	root = createRoot(container);
});

afterEach(() => {
	act(() => root.unmount());
});

const render = (target: string | undefined) =>
	act(() =>
		root.render(
			<ConfirmDialog
				target={target}
				onClose={onClose}
				title={(name) => `Delete ${name}?`}
				description="It can't be undone."
				actionLabel="Delete character"
				onConfirm={onConfirm}
			/>,
		),
	);

const dialog = () => document.querySelector("[role=alertdialog]");
const button = (label: string) =>
	Array.from(dialog()?.querySelectorAll("button") ?? []).find(
		(b) => b.textContent === label,
	);

describe("ConfirmDialog", () => {
	it("closes once the caller clears its target", () => {
		render("Ada");
		render(undefined);
		expect(dialog()).toBeNull();
	});

	it("names the latest target and hands it back on confirm", () => {
		render("Ada");
		render(undefined);
		render("Grace");
		expect(dialog()?.textContent).toContain("Delete Grace?");
		act(() => button("Delete character")?.click());
		expect(onConfirm).toHaveBeenCalledExactlyOnceWith("Grace");
	});

	it("cancel closes without confirming", () => {
		render("Ada");
		act(() => button("Cancel")?.click());
		expect(onClose).toHaveBeenCalledOnce();
		expect(onConfirm).not.toHaveBeenCalled();
	});
});
