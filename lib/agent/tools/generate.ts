import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { plural } from "@/lib/format";
import { Sparkles } from "@/components/ui/icon";
import { defineTool } from "./define-tool";
import { optionalElementIds } from "./inputs";

export const generate = defineTool({
	description: dedent`
	  Start generating elements, along with any missing or stale element they use. Omit ids for
	  every missing or stale element in the scenes. Provide ids to generate those again, even if
	  up to date. Requires YOLO mode to be on; when it is off, the call is refused and the user
	  can turn YOLO mode on or generate from the canvas themselves. Returns before they finish.
	  Skips elements with no prompt and the user's own uploads.
	`,
	input: z.object({ ids: optionalElementIds }),
	output: z.object({
		queued: z.array(z.string()),
		skipped: z.array(z.string()),
	}),
	icon: Sparkles,
	label: ({ ids }) =>
		ids?.length
			? `Generating ${ids.length} ${plural(ids.length, "element")}`
			: "Generating",
	execute: async ({ ids }, ctx) => {
		if (!ctx.readProject().yoloMode) {
			throw new Error(
				"YOLO mode is off, so I cannot start generations. Turn YOLO mode on or generate from the canvas.",
			);
		}
		return ctx.generate(ids);
	},
});
