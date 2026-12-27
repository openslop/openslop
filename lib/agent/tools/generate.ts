import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { plural } from "@/lib/format";
import { Sparkles } from "@/components/ui/icon";
import { defineTool } from "./define-tool";

export const generate = defineTool({
	description: dedent`
	  Start generating elements, along with any missing or stale element they use. Omit ids for
	  every missing or stale element in the scenes. Provide ids to generate those again, even if
	  up to date. Returns before they finish. Skips elements with no prompt and the user's own
	  uploads. pulledIn lists the stale results you didn't ask for that this also replaces, and
	  why. Tell the user about them.
	`,
	input: z.object({
		ids: z
			.array(z.string().min(1))
			.min(1)
			.optional()
			.describe("Element ids from read_script."),
	}),
	output: z.object({
		queued: z.array(z.string()),
		pulledIn: z.array(z.object({ id: z.string(), cause: z.string() })),
		skipped: z.array(z.string()),
	}),
	icon: Sparkles,
	label: ({ ids }) =>
		ids?.length
			? `Generating ${ids.length} ${plural(ids.length, "element")}`
			: "Generating",
	execute: async ({ ids }, ctx) => ctx.generate(ids),
});
