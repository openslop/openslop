// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { MediaToggle } from "../media-toggle";
import { TooltipProvider } from "../tooltip";

it("keeps an unavailable option reachable for its tooltip, but never picks it", () => {
	const onChange = vi.fn();
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	act(() =>
		root.render(
			<TooltipProvider>
				<MediaToggle
					value="top"
					onChange={onChange}
					options={[
						{ value: "top", label: "Top", text: "T" },
						{ value: "right", label: "Right", text: "R", unavailable: true },
					]}
				/>
			</TooltipProvider>,
		),
	);

	const right = container.querySelector<HTMLButtonElement>(
		'[aria-label="Right"]',
	);
	expect(right?.disabled).toBe(false);
	expect(right?.getAttribute("aria-disabled")).toBe("true");
	act(() => right?.click());
	expect(onChange).not.toHaveBeenCalled();
	act(() => root.unmount());
});
