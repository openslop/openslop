// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createEditor } from "slate";
import { Editable, Slate, withReact } from "slate-react";
import {
	durationDef,
	loopDef,
	loopsDef,
	motionDef,
	trimEndDef,
} from "@/lib/connectors/attributes/common";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
import { LOOPS_MIN, type ContentElement } from "@/lib/canvas/types";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AttributeBadge, FlatAttribute } from "../attribute-badge";
import { element } from "@/lib/canvas/__tests__/_assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import {
	chooseMenuItem,
	click,
	mountOnCanvas,
	openMenu,
} from "@/app/components/canvas/__tests__/_mount";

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

			await openMenu('button[aria-label="Motion: none"]');
			await chooseMenuItem("pushIn");

			const [written] = requireElement(canvas.editor, "el");
			expect(flatAttributes(written)).toMatchObject({
				motion: "pushIn",
				trimEnd: "4",
			});
		});
	});
});

describe("FlatAttribute", () => {
	let canvas: ReturnType<typeof mountOnCanvas>;
	afterEach(() => canvas.unmount());

	const mount = (attributes: Record<string, string>, def: AttributeDef) => {
		const mounted = elementWith(attributes);
		canvas = mountOnCanvas([mounted]);
		canvas.render(
			<TooltipProvider>
				<FlatAttribute element={mounted} def={def} />
			</TooltipProvider>,
		);
	};

	it("lays a range flat as a bounded number field instead of a slider", () => {
		mount({ duration: "9" }, durationDef(15));

		const field = document.querySelector('[role="spinbutton"]');
		expect(field?.getAttribute("aria-label")).toBe("Duration");
		expect(field?.getAttribute("aria-valuenow")).toBe("9");
		expect(field?.getAttribute("aria-valuemax")).toBe("15");
		expect(document.querySelector('[role="slider"]')).toBeNull();
	});

	it("lays a toggle flat as a switch that flips it", async () => {
		mount({ loop: "true" }, loopDef);

		await click(
			'label button[role="switch"][aria-label="Loop"][aria-checked="true"]',
		);

		const [written] = requireElement(canvas.editor, "el");
		expect(flatAttributes(written).loop).toBe("false");
	});
});
