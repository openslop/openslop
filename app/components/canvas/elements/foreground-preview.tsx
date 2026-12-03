import { CONTENT_TYPES, type ContentElement } from "@/lib/canvas/types";
import { useGenerate } from "../hooks/use-generate";
import { DitherLoader } from "./dither-loader";
import { MediaWithSkeleton } from "@/lib/components/media-with-skeleton";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { getTrimStart } from "@/lib/canvas/element-attributes";
import { mediaUrlAt } from "@/lib/render/clip-trim";

export function ForegroundPreview({ element }: { element: ContentElement }) {
	const { result, status } = useGenerate(element);
	const { outputKind } = CONTENT_TYPES[element.type];
	const url = getPrimaryUrl(result, outputKind);
	const generating = status.state === "generating";

	if (!url || generating) {
		return (
			<div className="relative w-full h-full rounded-lg overflow-hidden border bg-muted">
				<DitherLoader type={element.type} generating={generating} />
			</div>
		);
	}

	return (
		<div className="relative w-full h-full rounded-lg overflow-hidden border">
			<MediaWithSkeleton
				outputKind={outputKind}
				src={mediaUrlAt(url, getTrimStart(element))}
				alt="Scene preview"
			/>
		</div>
	);
}
