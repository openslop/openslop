"use client";

import { useSlateStatic } from "slate-react";
import { Undo } from "@/components/ui/icon";
import { applyElementVersion } from "@/lib/canvas/editor-ops";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { heldOf } from "@/lib/generation/snapshots";
import { hasEditsSinceResult } from "@/lib/generation/stale-reason";
import { ElementActionButton } from "./element-action-button";
import { useElementGeneration } from "./element-generation-context";

export function ResetButton({
	tooltip,
	onClick,
	className,
}: {
	tooltip: string;
	onClick: () => void;
	className?: string;
}) {
	return (
		<ElementActionButton
			icon={<Undo />}
			label="Reset"
			tooltip={tooltip}
			className={className}
			onClick={onClick}
		/>
	);
}

export function ResetEditsButton() {
	const editor = useSlateStatic();
	const queue = useGenerationQueue();
	const { element, node } = useElementGeneration();
	const edited = useQueueSelector((q) => hasEditsSinceResult(node, q));

	const reset = () => {
		const held = heldOf(queue.getElementSnapshot(node.id));
		if (!held) return;
		applyElementVersion(editor, element.id, { inputs: held.inputs });
	};

	if (!edited) return null;
	return (
		<ResetButton
			tooltip="Reset any edits made to this element"
			onClick={reset}
		/>
	);
}
