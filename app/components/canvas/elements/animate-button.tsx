"use client";

import { ReactEditor, useSlateStatic } from "slate-react";
import { MagicVideo } from "@/components/ui/icon";
import { useSloppy } from "@/app/components/sloppy/sloppy-provider";
import { WAIT_FOR_SLOPPY } from "@/app/components/sloppy/turn-display";
import { parentSceneId, sceneNumberOf } from "@/lib/canvas/scenes";
import type { ContentElement } from "@/lib/canvas/types";
import { isGenerationActive } from "@/lib/generation/element-generation";
import { animateImagePrompt } from "@/lib/script/refine/animate-prompt";
import { useEditorPanel } from "../panel/editor-panel-context";
import { ElementActionButton } from "./element-action-button";
import { useElementGeneration } from "./element-generation-context";

function animateBlocker(sloppyBusy: boolean, generating: boolean) {
	if (sloppyBusy) return WAIT_FOR_SLOPPY;
	if (generating) return "Wait for this element to finish generating";
	return null;
}

export function AnimateButton({ element }: { element: ContentElement }) {
	const editor = useSlateStatic();
	const { result, status } = useElementGeneration();
	const { send, loading } = useSloppy();
	const { setActive } = useEditorPanel();
	const blocker = animateBlocker(loading, isGenerationActive(status));

	return (
		<ElementActionButton
			icon={<MagicVideo />}
			label="Animate"
			tooltip={
				blocker ??
				`Turn this into a video element${result?.imageUrl ? " that starts from this image" : ""}`
			}
			unavailable={blocker !== null}
			onClick={() => {
				const path = ReactEditor.findPath(editor, element);
				setActive("sloppy");
				void send(
					animateImagePrompt(
						sceneNumberOf(editor.children, parentSceneId(editor, path)),
					),
				);
			}}
		/>
	);
}
