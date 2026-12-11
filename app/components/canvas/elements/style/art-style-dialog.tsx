"use client";

import { useSlateStatic } from "slate-react";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { useAsset } from "@/lib/canvas/use-assets";
import { setAsset } from "@/lib/canvas/asset-ops";
import { AssetDialog } from "../named-asset/asset-dialog";
import { TextAreaField } from "../named-asset/fields";
import { ArtStylePresets } from "./art-style-presets";

export function ArtStyleDialog({ onClose }: { onClose: () => void }) {
	const editor = useSlateStatic();
	const element = useAsset("asset_style");
	const style = element ? getElementBodyText(element) : "";
	const setStyle = (text: string) =>
		setAsset(editor, "asset_style", undefined, { text });

	return (
		<AssetDialog
			title="Art style"
			description="This text is added to every image and video prompt, including avatars, locations and props."
			className="max-w-3xl"
			onClose={onClose}
		>
			<TextAreaField
				label="Art Style Description"
				autoFocus
				rows={5}
				value={style}
				onChange={setStyle}
				placeholder="Describe the look of every image and video, or paste a full image prompt"
			/>

			<ArtStylePresets value={style} onSelect={setStyle} />
		</AssetDialog>
	);
}
