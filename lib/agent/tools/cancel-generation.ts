import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { plural } from "@/lib/format";
import { Stop } from "@/components/ui/icon";
import { defineTool } from "./define-tool";

export const cancelGeneration = defineTool({
	description: dedent`
	  Cancel elements that are queued or generating, along with any queued element left without
	  one it needs. Omit ids to cancel everything. Ids with nothing to cancel come back in
	  notRunning.
	`,
	input: z.object({
		ids: z
			.array(z.string().min(1))
			.min(1)
			.optional()
			.describe("Element ids from read_script."),
	}),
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
