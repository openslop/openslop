// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { element } from "@/lib/canvas/__tests__/_assets";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { findElementById } from "@/lib/canvas/editor-ops";
import {
	click,
	mountOnCanvas,
	type,
} from "@/app/components/canvas/__tests__/_mount";
import { trimEndDef } from "@/lib/connectors/attributes/common";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AttributeBadge } from "@/app/components/canvas/elements/attribute-badge";

let canvas: ReturnType<typeof mountOnCanvas>;

afterEach(() => canvas.unmount());

function mount(attributes: Record<string, string>) {
	canvas = mountOnCanvas([element("v1", "video", "", attributes)]);
	show(attributes);
}

function show(attributes: Record<string, string>) {
	canvas.render(
		<TooltipProvider>
			<AttributeBadge
				element={element("v1", "video", "", attributes)}
				def={trimEndDef}
			/>
		</TooltipProvider>,
	);
}

function field(): HTMLInputElement {
	const found = document.body.querySelector<HTMLInputElement>(
		'input[aria-label="Trim end in seconds"]',
	);
	if (!found) throw new Error("no trim end field");
	return found;
}

const stored = () => {
	const [video] = findElementById(canvas.editor, "v1") ?? [];
	return video && flatAttributes(video).trimEnd;
};

async function enter(text: string) {
	field().focus();
	await type(field(), text);
	await act(async () => {
		field().dispatchEvent(
			new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
		);
	});
}

describe("InputAttributeField", () => {
	it("writes the seconds typed into it once Enter is pressed", async () => {
		mount({});

		await enter("2.5");

		expect(stored()).toBe("2.5");
	});

	it("keeps the stored value when what was typed is not a number", async () => {
		mount({ trimEnd: "4" });

		await enter("abc");

		expect(stored()).toBe("4");
		expect(field().value).toBe("4");
	});

	it("clears the value when the field is emptied", async () => {
		mount({ trimEnd: "4" });

		await enter("");

		expect(stored()).toBeUndefined();
	});

	it("clears the value on Reset", async () => {
		mount({ trimEnd: "4" });

		await click('button[aria-label="Reset trim end"]');

		expect(stored()).toBeUndefined();
	});

	it("follows a value changed elsewhere, such as an undo", () => {
		mount({ trimEnd: "4" });

		show({ trimEnd: "6" });

		expect(field().value).toBe("6");
	});
});
