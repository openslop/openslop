"use client";

import type { ReactNode } from "react";
import { AlertCircleFilled, Hourglass, Sparkles } from "@/components/ui/icon";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import type { GenerationJob } from "@/lib/generation/element-generation";
import {
	ElementActionButton,
	type ElementActionLook,
} from "./element-action-button";
import { useGenerateControls } from "./generate-controls-context";

export function StaleIndicator({ reason }: { reason: string }) {
	return (
		<SimpleTooltip label={reason}>
			<Badge variant="indicator" size="xs">
				<AlertCircleFilled />
				<span aria-hidden="true" className="@max-2xl/element:hidden">
					Stale
				</span>
				<span className="sr-only">Stale: {reason}</span>
			</Badge>
		</SimpleTooltip>
	);
}

export function ElementStaleIndicator() {
	const { staleReason } = useGenerateControls();
	if (!staleReason) return null;
	return <StaleIndicator reason={staleReason} />;
}

type ButtonFace = { icon: ReactNode; label: string };

const BUTTON_FACE: Record<GenerationJob["state"], ButtonFace> = {
	generating: { icon: <Spinner />, label: "Generating…" },
	queued: { icon: <Hourglass />, label: "Queued" },
};

const GENERATE_FACE: ButtonFace = { icon: <Sparkles />, label: "Generate" };
const REGENERATE_FACE: ButtonFace = { icon: <Sparkles />, label: "Regenerate" };

const generateFace = (job: GenerationJob | null, hasResult: boolean) => {
	if (job) return BUTTON_FACE[job.state];
	return hasResult ? REGENERATE_FACE : GENERATE_FACE;
};

function generateTooltip(
	hasPrompt: boolean,
	hasResult: boolean,
	queuedReason: string | null,
) {
	if (queuedReason) return queuedReason;
	if (!hasPrompt) return "Add a prompt first";
	return hasResult ? "Regenerate this element" : "Generate this element";
}

export function GenerateButton({
	job,
	hasPrompt,
	hasResult,
	queuedReason,
	onGenerate,
	look,
	className,
}: {
	job: GenerationJob | null;
	hasPrompt: boolean;
	hasResult: boolean;
	queuedReason: string | null;
	onGenerate: () => void;
	look?: ElementActionLook;
	className?: string;
}) {
	const { icon, label } = generateFace(job, hasResult);
	return (
		<ElementActionButton
			icon={icon}
			label={label}
			variant="generate"
			look={look}
			className={className}
			unavailable={!hasPrompt || job !== null}
			onClick={onGenerate}
			tooltip={generateTooltip(hasPrompt, hasResult, queuedReason)}
		/>
	);
}

export function ElementGenerateButton({ look }: { look?: ElementActionLook }) {
	const { hasPrompt, result, job, queuedReason, generate } =
		useGenerateControls();
	return (
		<GenerateButton
			job={job}
			hasPrompt={hasPrompt}
			hasResult={result !== null}
			queuedReason={queuedReason}
			onGenerate={generate}
			look={look}
		/>
	);
}
