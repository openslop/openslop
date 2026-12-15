"use client";

import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { CloudUploadFilled } from "@/components/ui/icon";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { isUploaded } from "@/lib/project/media";
import { useProject } from "@/lib/project/use-project";
import { useGenerateControls } from "./generate-controls-context";

export function UploadedLabel({
	tooltip,
	size = "xs",
}: {
	tooltip: string;
	size?: ComponentProps<typeof Badge>["size"];
}) {
	return (
		<SimpleTooltip label={tooltip}>
			<Badge variant="muted" size={size}>
				<CloudUploadFilled />
				<span aria-hidden="true" className="@max-[6rem]/tile:hidden">
					Uploaded
				</span>
				<span className="sr-only">{tooltip}</span>
			</Badge>
		</SimpleTooltip>
	);
}

/** Marks the face of a tile showing the file at `url` when the user uploaded it. */
export function UploadedTileBadge({ url }: { url: string }) {
	const uploaded = useProject((state) => isUploaded(state.media, url));
	if (!uploaded) return null;
	return (
		<span className="absolute right-1 bottom-1 flex">
			<UploadedLabel tooltip="Uploaded, not generated" />
		</span>
	);
}

export function UploadedBadge() {
	const { result } = useGenerateControls();
	if (!result?.uploaded) return null;
	return <UploadedLabel tooltip="Uploaded, so Generate All skips it" />;
}
