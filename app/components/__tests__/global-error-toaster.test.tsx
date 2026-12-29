// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "sonner";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GlobalErrorToaster } from "../global-error-toaster";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

let root: Root;

beforeEach(() => {
	root = createRoot(document.createElement("div"));
	act(() => root.render(<GlobalErrorToaster />));
});

afterEach(() => act(() => root.unmount()));

it("tells the user about a failure nothing else handled", () => {
	window.dispatchEvent(
		Object.assign(new Event("unhandledrejection"), {
			reason: new Error("Could not save the project"),
		}),
	);

	expect(toast.error).toHaveBeenCalledExactlyOnceWith(
		"Could not save the project",
		expect.anything(),
	);
});
