import { dedent } from "@/lib/dedent";
import { z } from "zod";
import type { Descendant } from "slate";
import { Sparkles } from "@/components/ui/icon";
import { getCanvasElements } from "@/lib/canvas/assets";
import { getContentElements, isScene } from "@/lib/canvas/scenes";
import type { GeneratedElement } from "@/lib/canvas/types";
import { plural } from "@/lib/format";
import { generatedById } from "@/lib/generation/generation-graph";
import { defineTool } from "./define-tool";

const GenerateTargetSchema = z.discriminatedUnion("scope", [
	z.object({ scope: z.literal("project") }),
	z.object({
		scope: z.literal("scene"),
		scene: z.number().int().min(1).describe("The scene's number."),
	}),
	z.object({
		scope: z.literal("elements"),
		ids: z
			.array(z.string().min(1))
			.min(1)
			.describe("Element ids from read_script."),
	}),
]);

export type GenerateTarget = z.output<typeof GenerateTargetSchema>;

/** The generated elements `target` names in the document, failing loudly for a scene or id it lacks. */
export function targetElements(
	nodes: Descendant[],
	target: GenerateTarget,
): GeneratedElement[] {
	if (target.scope === "project") return getContentElements(nodes);
	if (target.scope === "scene") {
		const scene = nodes.filter(isScene)[target.scene - 1];
		if (!scene)
			throw new Error(
				`There is no scene ${target.scene}. Read the script for the scenes there are.`,
			);
		return scene.children;
	}
	const canvas = getCanvasElements(nodes);
	return target.ids.map((id) => {
		const found = generatedById(canvas, id);
		if (!found)
			throw new Error(
				`${id} is not an element that generates media. Read the script for the ids there are.`,
			);
		return found;
	});
}

export const generate = defineTool({
	description: dedent`
	  Queue generation for the whole project, one scene, or some elements. Only what has no
	  result or a stale one is queued: anything generated and current, already running, or with
	  no prompt is skipped. It returns at once; call read_generation later to see results.
	`,
	input: z.object({ target: GenerateTargetSchema }),
	output: z.string(),
	icon: Sparkles,
	label: ({ target }) => {
		if (target?.scope === "scene")
			return `Generating scene ${target.scene ?? ""}`;
		if (target?.scope === "elements" && target.ids?.length)
			return `Generating ${target.ids.length} ${plural(target.ids.length, "element")}`;
		return "Generating";
	},
	execute: async ({ target }, ctx) => {
		const { queued, skipped } = ctx.generate(target);
		return `Queued ${queued} ${plural(queued, "element")}, skipped ${skipped}.`;
	},
});
