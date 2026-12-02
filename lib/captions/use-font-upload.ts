"use client";

import { useFileUpload } from "@/lib/upload/use-file-upload";
import type { UploadedFont } from "./caption-fonts";

/** A font file goes to the blob store but not the media library, which holds only media. */
export const useFontUpload = (onUpload: (font: UploadedFont) => void) =>
	useFileUpload({
		kinds: ["font"],
		onUpload: (uploads) => {
			for (const { url } of uploads) onUpload({ url });
		},
	});
