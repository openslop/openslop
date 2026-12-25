"use client";

import { useSlateStatic } from "slate-react";
import { Undo } from "@/components/ui/icon";
import { applyElementVersion } from "@/lib/canvas/editor-ops";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { hasEditsSinceResult } from "@/lib/generation/stale-reason";
import {
	ElementActionButton,
	type ElementActionLook,
} from "./element-action-button";
import { useGenerateControls } from "./generate-controls-context";

export function ResetButton({
	tooltip,
	onClick,
	look,
	className,
}: {
	tooltip: string;
	onClick: () => void;
	look?: ElementActionLook;
	className?: string;
}) {
	return (
		<ElementActionButton
			icon={<Undo />}
			label="Reset"
			look={look}
			tooltip={tooltip}
			className={className}
			onClick={onClick}
		/>
	);
}

export function ResetEditsButton({ look }: { look?: ElementActionLook }) {
	const editor = useSlateStatic();
	const { element, node } = useGenerateControls();
	const edited = useQueueSelector((q) => hasEditsSinceResult(node, q));
	const version = useQueueSelector((q) => q.getVersion(node.id));

	if (!version || !edited) return null;
	return (
		<ResetButton
			tooltip="Reset any edits made to this element"
			onClick={() =>
				applyElementVersion(editor, element.id, { inputs: version.inputs })
			}
			look={look}
		/>
	);
}
