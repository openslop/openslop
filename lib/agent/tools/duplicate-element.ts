import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Copy } from "@/components/ui/icon";
import { defineTool } from "./define-tool";

export const duplicateElement = defineTool({
	description: dedent`
	  Copy an element in the scenes, with its text, attributes and any result it has, to right
	  after the original. Returns the copy's id.
	`,
	input: z.object({
		id: z
			.string()
			.min(1)
			.describe("The element's id, exactly as read_script gives it."),
	}),
	output: z.string(),
	icon: Copy,
	label: "Duplicating element",
	execute: async ({ id }, ctx) => ctx.duplicateElement(id),
});
