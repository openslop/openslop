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
	size,
}: {
	tooltip: string;
	size: ComponentProps<typeof Badge>["size"];
}) {
	return (
		<SimpleTooltip label={tooltip}>
			<Badge variant="muted" size={size}>
				<CloudUploadFilled />
				{size !== "icon" && <span aria-hidden="true">Uploaded</span>}
				<span className="sr-only">{tooltip}</span>
			</Badge>
		</SimpleTooltip>
	);
}

export function UploadedTileBadge({ url }: { url: string }) {
	const uploaded = useProject((state) => isUploaded(state.media, url));
	if (!uploaded) return null;
	return <UploadedLabel tooltip="Uploaded, not generated" size="icon" />;
}

export function UploadedBadge() {
	const { result } = useGenerateControls();
	if (!result?.uploaded) return null;
	return (
		<UploadedLabel tooltip="Uploaded, so Generate All skips it" size="icon" />
	);
}
