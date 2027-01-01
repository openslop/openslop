// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, expect, it } from "vitest";
import {
	click,
	mountOnCanvas,
	type,
} from "@/app/components/canvas/__tests__/_mount";
import { AttributeBadge } from "@/app/components/canvas/elements/attribute-badge";
import { TooltipProvider } from "@/components/ui/tooltip";
import { element } from "@/lib/canvas/__tests__/_assets";
import { findElementById } from "@/lib/canvas/editor-ops";
import { lyricsDef } from "@/lib/connectors/music/attributes";

const trigger = 'button[aria-label="Lyrics"]';

let canvas: ReturnType<typeof mountOnCanvas>;

afterEach(() => canvas.unmount());

async function openLyrics() {
	const song = element("m1", "music", "", {
		provider: "fal",
		model: "Mureka 9.5",
		lyrics: "Morning light",
	});
	canvas = mountOnCanvas([song]);
	canvas.render(
		<TooltipProvider>
			<AttributeBadge element={song} def={lyricsDef} />
		</TooltipProvider>,
	);
	await click(trigger);
	const field = document.body.querySelector("textarea");
	if (!field) throw new Error("no lyrics field");
	return field;
}

it("keeps the text typed once it closes", async () => {
	await type(await openLyrics(), "Evening rain");
	await click(trigger);
	expect(canvas.editor.children).toMatchObject([
		{ generationAttributes: { lyrics: "Evening rain" } },
	]);
});

it("drops what was typed on Escape", async () => {
	const field = await openLyrics();
	await type(field, "Evening rain");
	await act(async () => {
		field.dispatchEvent(
			new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
		);
	});
	expect(document.body.querySelector("textarea")).toBeNull();
	expect(canvas.editor.children).toMatchObject([
		{ generationAttributes: { lyrics: "Morning light" } },
	]);
});

it("unsets the attribute when its text is cleared", async () => {
	const field = await openLyrics();
	await type(field, "");
	await click(trigger);

	const [cleared] = findElementById(canvas.editor, "m1") ?? [];
	expect(cleared?.generationAttributes).not.toHaveProperty("lyrics");
});
