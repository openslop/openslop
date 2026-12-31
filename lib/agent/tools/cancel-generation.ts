import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { plural } from "@/lib/format";
import { Stop } from "@/components/ui/icon";
import { defineTool } from "./define-tool";
import { optionalElementIds } from "./inputs";

export const cancelGeneration = defineTool({
	description: dedent`
	  Cancel queued elements, along with any queued element left without one it needs. Leave
	  elements that are already generating to finish, because they are paid for either way.
	  Cancel a generating element, or omit ids to cancel everything, only when the user asks
	  you to stop running generations. Ids with nothing to cancel come back in notRunning.
	`,
	input: z.object({ ids: optionalElementIds }),
	output: z.object({
		cancelled: z.array(z.string()),
		notRunning: z.array(z.string()),
	}),
	icon: Stop,
	label: ({ ids }) =>
		ids?.length
			? `Cancelling ${ids.length} ${plural(ids.length, "generation")}`
			: "Cancelling generation",
	execute: async ({ ids }, ctx) => ctx.cancelGeneration(ids),
});
