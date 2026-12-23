// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createEditor } from "slate";
import { Editable, Slate, withReact } from "slate-react";
import {
	loopsDef,
	motionDef,
	trimEndDef,
} from "@/lib/connectors/attributes/common";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
import { LOOPS_MIN, type ContentElement } from "@/lib/canvas/types";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AttributeBadge } from "../attribute-badge";
import { element } from "@/lib/canvas/__tests__/_assets";
import { findElementById } from "@/lib/canvas/editor-ops";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";

const elementWith = (attributes: Record<string, string>) =>
	element("el", "video", "", attributes);

function render(element: ContentElement, def: AttributeDef) {
	const editor = withReact(createEditor());
	return renderToStaticMarkup(
		<TooltipProvider>
			<Slate editor={editor} initialValue={[element as never]}>
				<Editable />
				<AttributeBadge element={element} def={def} />
			</Slate>
		</TooltipProvider>,
	);
}

const control = (html: string) =>
	html.match(/aria-label="[^:]+: ([^"]*)"/)?.[1];

describe("AttributeBadge", () => {
	it("stays editable when the attribute key is absent", () => {
		const html = render(elementWith({}), motionDef);
		expect(html).toContain("aria-label");
		expect(control(html)).toBe("—");
	});

	it("shows the element's own value", () => {
		expect(control(render(elementWith({ motion: "pushIn" }), motionDef))).toBe(
			"pushIn",
		);
	});

	it("renders nothing for an attribute with no control", () => {
		expect(
			render(elementWith({ motion: "pushIn" }), {
				key: "motion",
				label: "Motion",
			}),
		).not.toContain("pushIn");
	});

	describe("seconds", () => {
		const reset = (html: string) =>
			html.match(/<button[^>]*aria-label="Reset trim end"[^>]*>/)?.[0];

		it("offers a reset once the field holds a value", () => {
			const html = render(elementWith({ trimEnd: "4" }), trimEndDef);
			expect(reset(html)).toBeDefined();
		});

		it("has nothing to reset while the field is on Auto", () => {
			const html = render(elementWith({}), trimEndDef);
			expect(reset(html)).toBeUndefined();
		});
	});

	describe("count", () => {
		const spinbutton = (html: string) =>
			html.match(/<div[^>]*role="spinbutton"[^>]*>/)?.[0] ?? "";

		it("is a number field with a floor and no ceiling", () => {
			const html = spinbutton(render(elementWith({ loops: "12" }), loopsDef));
			expect(html).toContain('aria-label="Loops"');
			expect(html).toContain('aria-valuenow="12"');
			expect(html).toContain(`aria-valuemin="${LOOPS_MIN}"`);
			expect(html).not.toContain("aria-valuemax");
		});
	});

	describe("a choice of options", () => {
		let canvas: ReturnType<typeof mountOnCanvas>;
		afterEach(() => canvas.unmount());

		it("writes the option picked to its element, leaving the other settings", async () => {
			const still = element("el", "image", "", {
				motion: "none",
				trimEnd: "4",
			});
			canvas = mountOnCanvas([still]);
			canvas.render(
				<TooltipProvider>
					<AttributeBadge element={still} def={motionDef} />
				</TooltipProvider>,
			);

			await act(async () => {
				const trigger = document.body.querySelector(
					'button[aria-label="Motion: none"]',
				);
				if (!trigger) throw new Error("no Motion menu");
				trigger.dispatchEvent(
					new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
				);
			});
			await act(async () => {
				const option = Array.from(
					document.body.querySelectorAll<HTMLElement>('[role="menuitemradio"]'),
				).find(({ textContent }) => textContent === "pushIn");
				if (!option) throw new Error("no pushIn option");
				option.click();
			});

			const [written] = findElementById(canvas.editor, "el") ?? [];
			expect(written && flatAttributes(written)).toMatchObject({
				motion: "pushIn",
				trimEnd: "4",
			});
		});
	});
});
