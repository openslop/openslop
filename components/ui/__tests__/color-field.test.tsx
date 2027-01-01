// @vitest-environment happy-dom

import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { click, pointer, type } from "@/app/components/canvas/__tests__/_mount";
import { ColorField } from "@/components/ui/color-field";
import { TooltipProvider } from "@/components/ui/tooltip";

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
afterEach(() => {
	act(() => root.render(null));
	vi.restoreAllMocks();
});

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

it.each([
	["a click outside", "body", "#ff000080"],
	[
		"a press on the saturation field",
		".react-colorful__saturation > div",
		"#ffffff80",
	],
])(
	"keeps an opacity retyped over an emptied box after %s",
	async (_, selector, expected) => {
		vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
			new DOMRect(0, 0, 100, 100),
		);
		function Harness() {
			const [color, setColor] = useState("#ff0000");
			return (
				<TooltipProvider>
					<ColorField
						label="Border color"
						value={color}
						swatches={[]}
						onChange={setColor}
					/>
				</TooltipProvider>
			);
		}
		act(() => root.render(<Harness />));
		await click('button[aria-label^="Border color"]');
		const opacity = document.querySelector('[role="spinbutton"]');
		if (!opacity) throw new Error("the picker has no opacity box");
		pointer(opacity, "pointerdown", 0);
		pointer(opacity, "pointerup", 0);
		const box = document.activeElement;
		if (!(box instanceof HTMLInputElement))
			throw new Error("the opacity box did not open");

		await type(box, "");
		expect(box.value).toBe("");

		await type(box, "50");
		const pressed = document.querySelector(selector);
		if (!pressed) throw new Error(`nothing matches ${selector}`);
		pointer(pressed, "pointerdown", 0);
		act(() => {
			pressed.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
		});
		expect(container.querySelector("button")?.getAttribute("aria-label")).toBe(
			`Border color: ${expected}`,
		);
	},
);
