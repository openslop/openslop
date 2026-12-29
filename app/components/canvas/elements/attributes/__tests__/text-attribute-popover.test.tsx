// @vitest-environment happy-dom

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

let canvas: ReturnType<typeof mountOnCanvas>;

afterEach(() => canvas.unmount());

it("unsets the attribute when its text is cleared", async () => {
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
	const trigger = 'button[aria-label="Lyrics"]';

	await click(trigger);
	const field = document.body.querySelector("textarea");
	if (!field) throw new Error("no lyrics field");
	await type(field, "");
	await click(trigger);

	const [cleared] = findElementById(canvas.editor, "m1") ?? [];
	expect(cleared?.generationAttributes).not.toHaveProperty("lyrics");
});
