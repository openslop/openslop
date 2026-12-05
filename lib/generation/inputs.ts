import { z } from "zod";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import type { CanvasElement } from "@/lib/canvas/types";

const NodeInputsSchema = z.object({
	prompt: z.string(),
	attributes: z.record(z.string(), z.union([z.string(), z.number()])),
	reads: z.record(z.string(), z.string()),
});

export type NodeInputs = z.infer<typeof NodeInputsSchema>;

export const GenerationInputsSchema = NodeInputsSchema.extend({
	dependencies: z.record(z.string(), z.string()),
});

export type GenerationInputs = z.infer<typeof GenerationInputsSchema>;

export function getPromptText(element: CanvasElement): string {
	return getElementBodyText(element).trim();
}
