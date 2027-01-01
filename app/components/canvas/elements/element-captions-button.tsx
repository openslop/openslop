"use client";

import { useState } from "react";
import { ActionMenu } from "@/components/ui/action-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
	CaptionsReady,
	CaptionsAlert,
	Hourglass,
	MagicCaptions,
} from "@/components/ui/icon";
import type { ContentElement } from "@/lib/canvas/types";
import { useElementCaptions } from "../hooks/use-element-captions";
import {
	CAPTIONS_PENDING,
	captionsActions,
	generateCaptionsItem,
	type CaptionsFace,
} from "./captions-menu";
import type { GenerateControls } from "../hooks/use-generate";
import { useGenerateControls } from "./generate-controls-context";
import { HeaderIconButton } from "./header-icon-button";

type Captions = ReturnType<typeof useElementCaptions>;

type Face = CaptionsFace & {
	variant?: "destructive";
	onSelect?: () => void;
};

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
	const [confirming, setConfirming] = useState<"regenerate" | "remove">();
	const closeConfirm = () => setConfirming(undefined);

	const face = faceOf(controls, captions);
	if (face)
		return (
			<HeaderIconButton
				label={face.label}
				variant={face.variant}
				unavailable={!face.onSelect}
				onClick={face.onSelect}
			>
				{face.icon}
			</HeaderIconButton>
		);

	const regenerate = captions.edited
		? () => setConfirming("regenerate")
		: captions.generate;

	return (
		<>
			<ActionMenu
				items={captionsActions({ ...captions, generate: regenerate }, () =>
					setConfirming("remove"),
				)}
				align="end"
			>
				<HeaderIconButton
					label={readyLabel(captions)}
					variant={captions.error ? "destructive" : undefined}
				>
					{captions.error ? <CaptionsAlert /> : <CaptionsReady />}
				</HeaderIconButton>
			</ActionMenu>
			<ConfirmDialog
				target={confirming === "regenerate" ? element : undefined}
				onClose={closeConfirm}
				title={() => "Regenerate this element's captions?"}
				description="New captions replace these, including the edits you made."
				actionLabel="Regenerate captions"
				onConfirm={captions.generate}
			/>
			<ConfirmDialog
				target={confirming === "remove" ? element : undefined}
				onClose={closeConfirm}
				title={() => "Remove this element's captions?"}
				description="Only this element loses its captions and any edits to them. Getting them back means generating them again."
				actionLabel="Remove captions"
				onConfirm={captions.remove}
			/>
		</>
	);
}
