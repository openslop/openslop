// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { Button } from "../button";
import { TooltipProvider } from "../tooltip";

it("keeps its text as its name, and leaves the tooltip to describe it", () => {
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	act(() =>
		root.render(
			<TooltipProvider>
				<Button tooltip="Caption 3 elements">Auto captions</Button>
			</TooltipProvider>,
		),
	);

	const button = container.querySelector("button");
	expect(button?.hasAttribute("aria-label")).toBe(false);
	expect(button?.textContent).toBe("Auto captions");
	act(() => root.unmount());
});
