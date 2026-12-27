"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Editor } from "slate";
import { useSlateSelector, useSlateStatic } from "slate-react";
import { shallow } from "zustand/shallow";
import { restoreDraft } from "@/lib/canvas/asset-ops";
import { getAssets } from "@/lib/canvas/assets";
import {
	CONTENT_TYPES,
	draftedType,
	isMediaDraftType,
	type MediaContentType,
} from "@/lib/canvas/types";
import type { UploadKind } from "@/lib/upload/upload-files";
import { createRequiredContext } from "@/lib/components/create-required-context";
import { useElementHistoryStore } from "@/lib/generation/generation-queue-provider";
import type { ElementVersion } from "@/lib/generation/versions";
import { useEditorPanel } from "../panel/editor-panel-context";
import { useAddDraftVersionsToMedia } from "./use-add-draft-versions-to-media";

export const draftIdsOf = (editor: Editor, kind?: UploadKind) =>
	getAssets(editor.children)
		.filter(
			(asset) =>
				isMediaDraftType(asset.type) &&
				(!kind || CONTENT_TYPES[draftedType(asset.type)].outputKind === kind),
		)
		.map((asset) => asset.id);

type MediaPanelValue = {
	type: MediaContentType;
	setType: (type: MediaContentType) => void;
	reuse: (version: ElementVersion) => void;
	/** Every draft, its versions loaded so media can be traced back to what made it. */
	draftIds: string[];
};

const [MediaPanelContext, useMediaPanel] =
	createRequiredContext<MediaPanelValue>("MediaPanelProvider");
export { useMediaPanel };

/** What the Media panel is making, kept while it is closed so a request loaded from anywhere opens on its type. */
export function MediaPanelProvider({ children }: { children: ReactNode }) {
	const editor = useSlateStatic();
	const { setActive } = useEditorPanel();
	const [type, setType] = useState<MediaContentType>("image");
	const draftIds = useSlateSelector(draftIdsOf, shallow);
	const { load: loadHistory } = useElementHistoryStore();
	useEffect(() => draftIds.forEach(loadHistory), [draftIds, loadHistory]);
	useAddDraftVersionsToMedia();
	const reuse = (version: ElementVersion) => {
		if (!isMediaDraftType(version.elementType))
			throw new Error(`"${version.elementType}" is not a media draft`);
		restoreDraft(editor, version.elementType, version);
		setType(draftedType(version.elementType));
		setActive("media");
	};
	return (
		<MediaPanelContext value={{ type, setType, reuse, draftIds }}>
			{children}
		</MediaPanelContext>
	);
}
