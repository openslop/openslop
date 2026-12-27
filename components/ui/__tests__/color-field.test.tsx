// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { ColorField } from "@/components/ui/color-field";
import { TooltipProvider } from "@/components/ui/tooltip";

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
afterEach(() => act(() => root.render(null)));

it.each([
	["#ff0000", "Border color: #ff0000"],
	[null, "Border color: None"],
])("reads out the color it holds: %s", (value, name) => {
	act(() =>
		root.render(
			<TooltipProvider>
				<ColorField
					label="Border color"
					value={value}
					swatches={[]}
					onChange={() => {}}
				/>
			</TooltipProvider>,
		),
	);

	expect(container.querySelector("button")?.getAttribute("aria-label")).toBe(
		name,
	);
});

it("follows a finger dragged across the color area", () => {
	const onChange = vi.fn();
	act(() =>
		root.render(
			<TooltipProvider>
				<ColorField
					label="Border color"
					value="#ff0000"
					swatches={[]}
					onChange={onChange}
				/>
			</TooltipProvider>,
		),
	);
	act(() => container.querySelector("button")?.click());
	const area = document.querySelector('[aria-label="Color"]');
	if (!area) throw new Error("no color area");
	vi.spyOn(area, "getBoundingClientRect").mockReturnValue(
		new DOMRect(0, 0, 100, 100),
	);
	const touch = (type: string, pageX: number) => {
		const touches = [{ identifier: 0, pageX, pageY: 0 }];
		const event = new Event(type, { bubbles: true, cancelable: true });
		act(() =>
			area.dispatchEvent(
				Object.assign(event, { touches, changedTouches: touches }),
			),
		);
	};

	touch("touchstart", 100);
	touch("touchmove", 0);

	expect(onChange).toHaveBeenLastCalledWith("#ffffff");
});
