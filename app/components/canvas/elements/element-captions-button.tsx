"use client";

import { useState, type ReactNode } from "react";
import { ActionMenu } from "@/components/ui/action-menu";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
	CaptionsReady,
	CaptionsAlert,
	Hourglass,
	MagicCaptions,
} from "@/components/ui/icon";
import {
	SimpleTooltip,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ContentElement } from "@/lib/canvas/types";
import { useElementCaptions } from "../hooks/use-element-captions";
import {
	CAPTIONS_PENDING,
	captionsActions,
	generateCaptionsItem,
} from "./captions-menu";
import type { GenerateControls } from "../hooks/use-generate";
import { useGenerateControls } from "./generate-controls-context";
import { HeaderIconButton } from "./header-icon-button";

type Captions = ReturnType<typeof useElementCaptions>;

interface Face {
	label: string;
	icon: ReactNode;
	variant?: "destructive";
	onSelect?: () => void;
}

const NOT_GENERATED: Face = {
	label: "Generate this element first to caption it",
	icon: <MagicCaptions />,
};

const GENERATING: Face = {
	label: "Captions wait for this element to finish generating",
	icon: <Hourglass />,
};

/** How the button looks before there are captions to act on; null once there are. */
function faceOf(
	{ result, job }: Pick<GenerateControls, "result" | "job">,
	captions: Captions,
): Face | null {
	if (!result) return NOT_GENERATED;
	if (job !== null) return GENERATING;
	if (captions.job) return CAPTIONS_PENDING[captions.job.state];
	if (captions.captioned) return null;
	return generateCaptionsItem(captions);
}

function FaceButton({ face }: { face: Face }) {
	return (
		<SimpleTooltip label={face.label}>
			<HeaderIconButton
				ariaLabel={face.label}
				variant={face.variant ?? "quiet"}
				unavailable={!face.onSelect}
				onClick={face.onSelect}
			>
				{face.icon}
			</HeaderIconButton>
		</SimpleTooltip>
	);
}

function readyLabel(captions: Captions) {
	if (captions.error)
		return `Regenerating captions failed: ${captions.error}. The last captions still show`;
	return captions.edited
		? "Captions ready, edited in the player"
		: "Captions ready";
}

export function ElementCaptionsButton({
	element,
}: {
	element: ContentElement;
}) {
	const controls = useGenerateControls();
	const captions = useElementCaptions(element, controls.result);
	const [removing, setRemoving] = useState(false);

	const face = faceOf(controls, captions);
	if (face) return <FaceButton face={face} />;

	const label = readyLabel(captions);
	return (
		<>
			<Tooltip>
				<ActionMenu
					items={captionsActions(captions, () => setRemoving(true))}
					align="end"
				>
					<TooltipTrigger asChild>
						<HeaderIconButton
							ariaLabel={label}
							variant={captions.error ? "destructive" : "quiet"}
						>
							{captions.error ? <CaptionsAlert /> : <CaptionsReady />}
						</HeaderIconButton>
					</TooltipTrigger>
				</ActionMenu>
				<TooltipContent>{label}</TooltipContent>
			</Tooltip>
			<ConfirmDeleteDialog
				target={removing ? element : undefined}
				onClose={() => setRemoving(false)}
				title={() => "Remove this element's captions?"}
				description="Only this element loses its captions and any edits to them. Getting them back means generating them again."
				actionLabel="Remove captions"
				onConfirm={captions.remove}
			/>
		</>
	);
}
