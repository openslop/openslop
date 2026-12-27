"use client";

import { Mic } from "@/components/ui/icon";
import type { ContentElement } from "@/lib/canvas/types";
import { useAssetEditors } from "./asset-edit-context";
import { HeaderIconButton } from "./header-icon-button";

/** Opens the editor of the voice its speaker speaks with, once it has one. */
export function ElementVoiceButton({ element }: { element: ContentElement }) {
	const { editAsset } = useAssetEditors();
	const name = element.generationAttributes?.name;
	if (!name) return null;

	return (
		<HeaderIconButton
			label="Edit voice"
			onClick={() => editAsset("asset_voice", name)}
		>
			<Mic />
		</HeaderIconButton>
	);
}
