"use client";

import { useState, type ReactNode } from "react";
import { useSlateStatic } from "slate-react";
import { isScriptEmpty } from "@/lib/canvas/scenes";
import { createRequiredContext } from "@/lib/components/create-required-context";

type Workspace = {
	showWorkspace: boolean;
	openWorkspace: () => void;
};

const [WorkspaceContext, useWorkspace] =
	createRequiredContext<Workspace>("WorkspaceProvider");

export const useShowWorkspace = () => useWorkspace().showWorkspace;
export const useOpenWorkspace = () => useWorkspace().openWorkspace;

/** The composer shows until the document has content or the user skips past it. */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
	const editor = useSlateStatic();
	const [showWorkspace, setShowWorkspace] = useState(
		() => !isScriptEmpty(editor.children),
	);

	return (
		<WorkspaceContext
			value={{ showWorkspace, openWorkspace: () => setShowWorkspace(true) }}
		>
			{children}
		</WorkspaceContext>
	);
}
