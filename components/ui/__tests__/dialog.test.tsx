// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast, Toaster } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "../dialog";

const container = document.body.appendChild(document.createElement("div"));
const onOpenChange = vi.fn();
let root: Root;

beforeEach(async () => {
	vi.useFakeTimers();
	root = createRoot(container);
	await act(async () => {
		root.render(
			<>
				<Toaster />
				<Dialog open onOpenChange={onOpenChange}>
					<DialogContent>
						<DialogTitle>New asset</DialogTitle>
						<DialogDescription>Pick a name.</DialogDescription>
					</DialogContent>
				</Dialog>
			</>,
		);
	});
	await act(async () => {
		toast.error("Upload failed", { closeButton: true });
		// Radix starts listening for outside presses a tick after it opens.
		vi.advanceTimersByTime(1);
	});
});

afterEach(() => {
	act(() => root.unmount());
	vi.useRealTimers();
});

const press = (selector: string) =>
	act(async () => {
		const target = document.querySelector(selector);
		if (!target) throw new Error(`nothing matches ${selector}`);
		target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
	});

describe("DialogContent", () => {
	it("stays open when a toast over it is pressed", async () => {
		await press("[data-sonner-toast] [data-close-button]");
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("closes when its backdrop is pressed", async () => {
		await press('[data-slot="dialog-overlay"]');
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});
});
