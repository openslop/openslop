"use client";

import type { ReactNode } from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";
import type { GeneratedElement } from "@/lib/canvas/types";
import { useGenerate, type GenerateControls } from "../hooks/use-generate";

const [GenerateControlsContext, useGenerateControls] =
	createRequiredContext<GenerateControls>("GenerateControlsContext");
export { useGenerateControls };

/** One subscription per element; children pass through, so a queue tick re-renders only the consumers. */
export function GenerateControlsProvider({
	element,
	children,
}: {
	element: GeneratedElement;
	children: ReactNode;
}) {
	const controls = useGenerate(element);
	return (
		<GenerateControlsContext value={controls}>
			{children}
		</GenerateControlsContext>
	);
}
