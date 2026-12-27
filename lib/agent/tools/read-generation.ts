import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Sparkles } from "@/components/ui/icon";
import { describeStates } from "../element-state";
import { defineTool } from "./define-tool";

export const readGeneration = defineTool({
	description: dedent`
	  Read where each generatable element stands: ungenerated, queued, generating, generated,
	  stale (and why), failed (and the error), or uploaded, and whether YOLO mode is on. It
	  changes as elements generate, so don't rely on an earlier read.
	`,
	input: z.object({}),
	output: z.string(),
	icon: Sparkles,
	label: "Reading generations",
	execute: async (_input, ctx) => {
		const states = ctx.elementStates();
		return [
			`YOLO mode is ${ctx.readProject().yoloMode ? "on" : "off"}.`,
			states.length
				? describeStates(states)
				: "No element on the canvas generates media.",
		].join("\n");
	},
	retention: "turn",
});
