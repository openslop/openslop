import { dedent } from "@/lib/dedent";
import { z } from "zod";
import compact from "lodash/compact";
import { plural } from "@/lib/format";
import { Sparkles } from "@/components/ui/icon";
import { defineTool } from "./define-tool";

export const generate = defineTool({
	description: dedent`
	  Start generating elements, along with any missing or stale asset they use. Omit ids for
	  every element in the scenes that is missing or stale. Provide ids to generate those
	  elements again, even ones that are up to date. Never replaces an upload. Returns right
	  away, before anything is generated.
	`,
	input: z.object({
		ids: z
			.array(z.string().min(1))
			.min(1)
			.optional()
			.describe("Element ids from read_script."),
	}),
	output: z.string(),
	icon: Sparkles,
	label: ({ ids }) =>
		ids?.length
			? `Generating ${ids.length} ${plural(ids.length, "element")}`
			: "Generating",
	execute: async ({ ids }, ctx) => {
		const { queued, skipped } = ctx.generate(ids);
		return compact([
			queued.length
				? `Generating ${queued.join(", ")}.`
				: "Nothing to generate.",
			skipped.length &&
				`Skipped ${skipped.join(", ")}: no prompt, or the user's own file.`,
		]).join("\n");
	},
});
