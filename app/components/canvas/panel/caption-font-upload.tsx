"use client";

import { CloudUpload } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import type { UploadedFont } from "@/lib/captions/caption-fonts";
import { useFontUpload } from "@/lib/captions/use-font-upload";

export function CaptionFontUpload({
	onUpload,
}: {
	onUpload: (font: UploadedFont) => void;
}) {
	const { openPicker, uploading, inputElement } = useFontUpload(onUpload);

	return (
		<>
			{inputElement}
			<TooltipIconButton
				label="Upload font"
				variant="quiet"
				disabled={uploading.length > 0}
				onClick={openPicker}
			>
				<CloudUpload />
			</TooltipIconButton>
		</>
	);
}
