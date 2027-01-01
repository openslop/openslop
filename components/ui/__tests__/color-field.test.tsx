// @vitest-environment happy-dom

import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import { click, type } from "@/app/components/canvas/__tests__/_mount";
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

it("lets the opacity box be emptied and retyped", async () => {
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
	const box = document.querySelector<HTMLInputElement>("input[type=number]");
	if (!box) throw new Error("the picker has no opacity box");

	await type(box, "");
	expect(box.value).toBe("");

	await type(box, "50");
	expect(container.querySelector("button")?.getAttribute("aria-label")).toBe(
		"Border color: #ff000080",
	);
});
