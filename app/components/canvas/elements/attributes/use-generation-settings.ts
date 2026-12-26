"use client";

import { useSlateSelector } from "slate-react";
import { elementSchema } from "@/lib/canvas/element-connector";
import { isContentElement } from "@/lib/canvas/guards";
import { getContentElements, previousVisual } from "@/lib/canvas/scenes";
import type { GeneratableElement } from "@/lib/canvas/types";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";

export function useGenerationSettings(
	element: GeneratableElement,
): AttributeDef[] {
	const defs = elementSchema(element).generationSettingsDefs;
	const needsPrevious = defs.some((def) => def.needsPreviousVisual);
	const hasPrevious = useSlateSelector(
		(editor) =>
			needsPrevious &&
			isContentElement(element) &&
			previousVisual(getContentElements(editor.children), element.id) !==
				undefined,
	);
	return hasPrevious ? defs : defs.filter((def) => !def.needsPreviousVisual);
}
