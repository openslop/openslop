import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { History } from "@/components/ui/icon";
import { defineTool } from "./define-tool";

export const readHistory = defineTool({
	description: dedent`
	  List every version of an element's result, newest first, with its URL, when it was made
	  and whether it is the current one. To put an earlier one back, pass its URL to
	  set_element_result, on the element types it takes.
	`,
	input: z.object({
		id: z
			.string()
			.min(1)
			.describe("The element's id, exactly as read_script gives it."),
	}),
	output: z.array(
		z.object({
			url: z.string().optional(),
			createdAt: z.string(),
			current: z.boolean(),
		}),
	),
	icon: History,
	label: "Reading history",
	execute: async ({ id }, ctx) => {
		const { versions, activeIndex } = await ctx.elementHistory(id);
		return versions
			.map(({ result, createdAt }, index) => ({
				url: result.videoUrl ?? result.imageUrl ?? result.audioUrl,
				createdAt,
				current: index === activeIndex,
			}))
			.reverse();
	},
	retention: "turn",
});
