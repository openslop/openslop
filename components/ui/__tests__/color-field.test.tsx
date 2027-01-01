// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { ColorField } from "@/components/ui/color-field";
import { TooltipProvider } from "@/components/ui/tooltip";

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
afterEach(() => act(() => root.render(null)));

it("clears the color from its empty swatch", async () => {
	let cleared = false;
	act(() =>
		root.render(
			<TooltipProvider>
				<ColorField
					label="Border color"
					value="#ff0000"
					swatches={[]}
					empty={{ label: "No border", onSelect: () => (cleared = true) }}
					onChange={() => {}}
				/>
			</TooltipProvider>,
		),
	);

	await click('[aria-label="Border color: #ff0000"]');
	await click('[aria-label="No border"]');

	expect(cleared).toBe(true);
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
