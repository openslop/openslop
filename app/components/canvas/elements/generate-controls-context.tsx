"use client";

import type { ReactNode } from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";
import type { GeneratedElement } from "@/lib/canvas/types";
import { useGenerate, type GenerateControls } from "../hooks/use-generate";

const [GenerateControlsContext, useGenerateControls] =
	createRequiredContext<GenerateControls>("GenerateControlsContext");
export { useGenerateControls };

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
