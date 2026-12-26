"use client";

import { useSlateStatic } from "slate-react";
import { Undo } from "@/components/ui/icon";
import { applyElementVersion } from "@/lib/canvas/editor-ops";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { hasEditsSinceResult } from "@/lib/generation/stale-reason";
import { ElementActionButton } from "./element-action-button";
import { useGenerateControls } from "./generate-controls-context";
import { HeaderIconButton } from "./header-icon-button";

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

const RESET_EDITS = "Reset any edits made to this element";

function useResetEdits() {
	const editor = useSlateStatic();
	const { element, node } = useGenerateControls();
	const edited = useQueueSelector((q) => hasEditsSinceResult(node, q));
	const version = useQueueSelector((q) => q.getVersion(node.id));
	if (!version || !edited) return null;
	return () =>
		applyElementVersion(editor, element.id, { inputs: version.inputs });
}

export function ResetEditsButton() {
	const reset = useResetEdits();
	if (!reset) return null;
	return <ResetButton tooltip={RESET_EDITS} onClick={reset} />;
}

export function HeaderResetEditsButton() {
	const reset = useResetEdits();
	if (!reset) return null;
	return (
		<HeaderIconButton label={RESET_EDITS} onClick={reset}>
			<Undo />
		</HeaderIconButton>
	);
}
