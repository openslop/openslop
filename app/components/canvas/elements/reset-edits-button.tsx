"use client";

import { useSlateStatic } from "slate-react";
import { Undo } from "@/components/ui/icon";
import { applyElementVersion } from "@/lib/canvas/editor-ops";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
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
	const queue = useGenerationQueue();
	const { element, node } = useGenerateControls();
	const edited = useQueueSelector((q) => hasEditsSinceResult(node, q));

	const reset = () => {
		const version = queue.getReadyVersion(node.id);
		if (!version) return;
		applyElementVersion(editor, element.id, { inputs: version.inputs });
	};

	if (!edited) return null;
	return (
		<ResetButton
			tooltip="Reset any edits made to this element"
			onClick={reset}
			look={look}
		/>
	);
}
