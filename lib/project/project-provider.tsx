"use client";

import type { ReactNode } from "react";
import type { SloppyConversation } from "@/lib/agent/types";
import { createRequiredContext } from "@/lib/components/create-required-context";

type LoadedProject = {
	projectId: string;
	initialScript: string;
	initialConversation: SloppyConversation;
};

const [LoadedProjectContext, useLoadedProject] =
	createRequiredContext<LoadedProject>("ProjectProvider");

export const useProjectId = () => useLoadedProject().projectId;
export const useInitialScript = () => useLoadedProject().initialScript;
export const useInitialConversation = () =>
	useLoadedProject().initialConversation;

/** What the page loaded and no store below owns. */
export function ProjectProvider({
	children,
	...loaded
}: LoadedProject & { children: ReactNode }) {
	return <LoadedProjectContext value={loaded}>{children}</LoadedProjectContext>;
}
