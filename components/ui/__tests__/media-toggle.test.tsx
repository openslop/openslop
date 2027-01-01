// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { MediaToggle, MediaToggleFlags } from "../media-toggle";
import { TooltipProvider } from "../tooltip";

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
afterEach(() => act(() => root.render(null)));

it("keeps an unavailable option reachable for its tooltip, but never picks it", () => {
	const onChange = vi.fn();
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
});

it("turns on or off only the flag pressed", () => {
	const onToggle = vi.fn();
	act(() =>
		root.render(
			<TooltipProvider>
				<MediaToggleFlags
					values={{ bold: true, italic: false }}
					onToggle={onToggle}
					options={[
						{ value: "bold", label: "Bold", text: "B" },
						{ value: "italic", label: "Italic", text: "I" },
					]}
				/>
			</TooltipProvider>,
		),
	);
	const press = (label: string) =>
		act(() =>
			container
				.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)
				?.click(),
		);

	press("Italic");
	expect(onToggle).toHaveBeenCalledExactlyOnceWith("italic", true);

	onToggle.mockClear();
	press("Bold");
	expect(onToggle).toHaveBeenCalledExactlyOnceWith("bold", false);
});
