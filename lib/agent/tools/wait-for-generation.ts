import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Hourglass } from "@/components/ui/icon";
import { sleep } from "@/lib/utils";
import { describeStates } from "../element-state";
import { defineTool } from "./define-tool";

/** MCP clients give a call 60 seconds, and what the user says to Sloppy waits for it. */
const MAX_WAIT_MS = 50_000;

export const waitForGeneration = defineTool({
	description: dedent`
	  Wait for elements to finish generating, then read where each one stands. Answers after
	  ${MAX_WAIT_MS / 1000} seconds even if some are still going: call it again for those. One the user
	  cancelled reads as it did before: leave it unless they ask.
	`,
	input: z.object({
		ids: z
			.array(z.string().min(1))
			.min(1)
			.describe("The element ids generate returned."),
	}),
	output: z.string(),
	icon: Hourglass,
	retention: "turn",
	label: "Waiting for generations",
	execute: async ({ ids }, ctx) => {
		await Promise.race([ctx.generationSettled(ids), sleep(MAX_WAIT_MS)]);
		return describeStates(
			ctx.elementStates().filter(({ id }) => ids.includes(id)),
		);
	},
});
