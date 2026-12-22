"use client";

import { useState, type ReactNode } from "react";
import { useSlateStatic } from "slate-react";
import { restoreDraft } from "@/lib/canvas/asset-ops";
import {
	draftedType,
	isMediaDraftType,
	type MediaContentType,
} from "@/lib/canvas/types";
import { createRequiredContext } from "@/lib/components/create-required-context";
import type { ElementVersion } from "@/lib/generation/versions";
import { useEditorPanel } from "../panel/editor-panel-context";
import { useAddDraftVersionsToMedia } from "./use-add-draft-versions-to-media";

type MediaPanelValue = {
	type: MediaContentType;
	setType: (type: MediaContentType) => void;
	reuse: (version: ElementVersion) => void;
};

const [MediaPanelContext, useMediaPanel] =
	createRequiredContext<MediaPanelValue>("MediaPanelProvider");
export { useMediaPanel };

/** What the Media panel is making, kept while it is closed so a request loaded from anywhere opens on its type. */
export function MediaPanelProvider({ children }: { children: ReactNode }) {
	const editor = useSlateStatic();
	const { setActive } = useEditorPanel();
	const [type, setType] = useState<MediaContentType>("image");
	useAddDraftVersionsToMedia();
	const reuse = (version: ElementVersion) => {
		if (!isMediaDraftType(version.elementType))
			throw new Error(`"${version.elementType}" is not a media draft`);
		restoreDraft(editor, version.elementType, version);
		setType(draftedType(version.elementType));
		setActive("media");
	};
	return (
		<MediaPanelContext value={{ type, setType, reuse }}>
			{children}
		</MediaPanelContext>
	);
}
