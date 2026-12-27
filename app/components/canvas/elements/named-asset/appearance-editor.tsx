"use client";

import { useRef } from "react";
import { useSlateStatic } from "slate-react";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { updateElementText } from "@/lib/canvas/editor-ops";
import { kindOfType, type ImageAssetType } from "@/lib/canvas/assets";
import type { AssetElement } from "@/lib/canvas/types";
import { ModelAttribute } from "../attributes/model-attribute";
import { GenerateControlsProvider } from "../generate-controls-context";
import {
	ElementGenerateButton,
	ElementStaleIndicator,
} from "../generate-button";
import { ElementHistoryPopover } from "../element-history-popover";
import { useUploadLock } from "../upload-lock";
import { GenerationSettingsMenu } from "../element-settings";
import { ResetEditsButton } from "../reset-edits-button";
import { AddMediaButton } from "../element-media-picker";
import { OutputPreview } from "../output-preview";
import { TextAreaField } from "./fields";

function focusAtEnd(textarea: HTMLTextAreaElement | null) {
	if (!textarea) throw new Error("The appearance field is not mounted");
	textarea.focus();
	textarea.setSelectionRange(textarea.value.length, textarea.value.length);
}

function AppearanceField({
	element,
	modelLabel,
}: {
	element: AssetElement<ImageAssetType>;
	modelLabel: string;
}) {
	const editor = useSlateStatic();
	const ref = useRef<HTMLTextAreaElement>(null);
	const unlockButton = useUploadLock(() => focusAtEnd(ref.current));
	return (
		<TextAreaField
			ref={ref}
			lock={unlockButton}
			className="min-h-0 flex-1"
			label="Appearance"
			autoFocus
			aside={
				<div className="flex items-center gap-1">
					<ModelAttribute element={element} label={modelLabel} />
					<GenerationSettingsMenu element={element} />
					<ElementHistoryPopover elementId={element.id} />
				</div>
			}
			value={getElementBodyText(element)}
			onChange={(text) => updateElementText(editor, element.id, text)}
			placeholder={`Describe the ${kindOfType(element.type)}'s appearance`}
		/>
	);
}

export function AppearanceEditor({
	name,
	element,
	modelLabel,
}: {
	name: string;
	element: AssetElement<ImageAssetType>;
	modelLabel: string;
}) {
	return (
		<GenerateControlsProvider element={element}>
			<div className="grid gap-4 sm:grid-cols-2">
				<div className="@container/element flex min-w-0 flex-col gap-2">
					<AppearanceField element={element} modelLabel={modelLabel} />
					<div className="flex items-center justify-end gap-2">
						<ElementStaleIndicator />
						<ResetEditsButton />
						<AddMediaButton />
						<ElementGenerateButton />
					</div>
				</div>
				<OutputPreview outputKind="image" name={name} />
			</div>
		</GenerateControlsProvider>
	);
}
