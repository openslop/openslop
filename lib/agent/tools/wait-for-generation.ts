import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Hourglass } from "@/components/ui/icon";
import { sleep } from "@/lib/utils";
import { describeStates } from "../element-state";
import { defineTool } from "./define-tool";

/** Under the 60 seconds MCP clients give a call to answer. */
const MAX_WAIT_MS = 50_000;

export const waitForGeneration = defineTool({
	description: dedent`
	  Wait for elements to finish generating, then read where each one stands. Call it after
	  generate. It answers after ${MAX_WAIT_MS / 1000} seconds even if some are still going, so call it again
	  for those.
	`,
	input: z.object({
		ids: z
			.array(z.string().min(1))
			.min(1)
			.describe("The element ids generate returned."),
	}),
	output: z.string(),
	icon: Hourglass,
	label: "Waiting for generations",
	execute: async ({ ids }, ctx) => {
		await Promise.race([ctx.generationSettled(ids), sleep(MAX_WAIT_MS)]);
		return describeStates(ctx.elementStates(ids));
	},
	retention: "turn",
});
