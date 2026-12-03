"use client";

import type { ReactNode } from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";
import type { GeneratedElement } from "@/lib/canvas/types";
import { useGenerate } from "../hooks/use-generate";

type GenerationContextValue = ReturnType<typeof useGenerate> & {
	element: GeneratedElement;
};

const [ElementGenerationContext, useElementGeneration] =
	createRequiredContext<GenerationContextValue>("ElementGenerationContext");
export { useElementGeneration };

/** One subscription per element; children pass through, so a queue tick re-renders only the consumers. */
export function ElementGenerationProvider({
	element,
	children,
}: {
	element: GeneratedElement;
	children: ReactNode;
}) {
	const generation = useGenerate(element);
	return (
		<ElementGenerationContext value={{ ...generation, element }}>
			{children}
		</ElementGenerationContext>
	);
}
