import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Sparkles } from "@/components/ui/icon";
import { defineTool } from "./define-tool";

export const readGeneration = defineTool({
	description: dedent`
	  Read where each generated element stands: ungenerated, queued, generating, generated,
	  stale (and why), failed (and the error), or uploaded, and whether YOLO mode is on. It
	  changes as generations run, so don't rely on an earlier read.
	`,
	input: z.object({}),
	output: z.string(),
	icon: Sparkles,
	label: "Reading generations",
	execute: async (_input, ctx) => {
		const mode = ctx.readProject().yoloMode
			? "YOLO mode is on: what you write or change generates by itself."
			: "YOLO mode is off: nothing generates until the user, or you when asked, starts it.";
		const lines = ctx
			.elementStates()
			.map(
				({ id, state, detail }) =>
					`- ${id}: ${state}${detail ? ` (${detail})` : ""}`,
			);
		return [
			mode,
			...(lines.length ? lines : ["No element on the canvas generates media."]),
		].join("\n");
	},
	retention: "turn",
});
