// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
	durationDef,
	loopDef,
	loopsDef,
	motionDef,
} from "@/lib/connectors/attributes/common";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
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

describe("AttributeBadge", () => {
	describe("count", () => {
		let canvas: ReturnType<typeof mountOnCanvas>;
		afterEach(() => canvas.unmount());

		it("writes the count stepped to its element", async () => {
			const rain = element("el", "sound", "", { loops: "12" });
			canvas = mountOnCanvas([rain]);
			canvas.render(
				<TooltipProvider>
					<AttributeBadge element={rain} def={loopsDef} />
				</TooltipProvider>,
			);

			await act(async () =>
				document.body
					.querySelector('[role="spinbutton"]')
					?.dispatchEvent(
						new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
					),
			);

			const [written] = requireElement(canvas.editor, "el");
			expect(flatAttributes(written)).toMatchObject({ loops: "13" });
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

		it("writes the side of a toggle picked to its element", async () => {
			const clip = element("el", "video", "", { loop: "true" });
			canvas = mountOnCanvas([clip]);
			canvas.render(
				<TooltipProvider>
					<AttributeBadge element={clip} def={loopDef} />
				</TooltipProvider>,
			);

			await click('[aria-label="Loop"] [role="radio"][aria-checked="false"]');

			const [written] = requireElement(canvas.editor, "el");
			expect(flatAttributes(written).loop).toBe("false");
		});
	});
});

describe("FlatAttribute", () => {
	let canvas: ReturnType<typeof mountOnCanvas>;
	afterEach(() => canvas.unmount());

	const mount = (attributes: Record<string, string>, def: AttributeDef) => {
		const mounted = element("el", "video", "", attributes);
		canvas = mountOnCanvas([mounted]);
		canvas.render(
			<TooltipProvider>
				<FlatAttribute element={mounted} def={def} />
			</TooltipProvider>,
		);
	};

	it("lays a range flat as a bounded number field instead of a slider", () => {
		mount(
			{ duration: "9" },
			durationDef({ minDurationSec: 4, maxDurationSec: 15 }),
		);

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
