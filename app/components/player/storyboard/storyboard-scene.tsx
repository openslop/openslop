import type { KeyboardEvent } from "react";
import { useIsActiveScene } from "@/app/components/scene-selection/active-scene-context";
import { sceneLabel } from "@/lib/canvas/constants";
import { cn } from "@/lib/utils";
import { CONTENT_TYPES, type ContentElement } from "@/lib/canvas/types";
import { useGenerationJob } from "@/app/components/canvas/hooks/use-generation-job";
import { DitherLoader } from "@/app/components/canvas/elements/dither-loader";
import { MediaWithSkeleton } from "@/lib/components/media-with-skeleton";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { getTrimStart } from "@/lib/canvas/element-attributes";
import { mediaUrlAt } from "@/lib/render/clip-trim";
import type { StoryboardItem } from "./storyboard-scenes";

export function StoryboardScene({
	item,
	aspectRatio,
	onSelect,
	onRequestDelete,
}: {
	item: StoryboardItem;
	aspectRatio: string;
	onSelect: () => void;
	onRequestDelete: () => void;
}) {
	const isActive = useIsActiveScene(item.scene.id);

	const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
		if (event.key !== "Delete" && event.key !== "Backspace") return;
		event.preventDefault();
		onRequestDelete();
	};

	return (
		<div className="flex shrink-0 flex-col items-center gap-1.5">
			<button
				type="button"
				aria-label={sceneLabel(item.sceneNumber)}
				aria-current={isActive ? "true" : undefined}
				onClick={onSelect}
				onKeyDown={handleKeyDown}
				className={cn(
					"rounded-sm p-0.5 transition-colors focus-ring",
					isActive ? "scene-active bg-element-card" : "hover:bg-surface-hover",
				)}
			>
				<div className="h-14" style={{ aspectRatio }}>
					{item.foreground ? (
						<ForegroundPreview element={item.foreground} />
					) : (
						<div className="h-full w-full rounded-lg border bg-muted" />
					)}
				</div>
			</button>
			<span className="text-badge-xs text-muted-foreground">
				{item.sceneNumber}
			</span>
		</div>
	);
}

function ForegroundPreview({ element }: { element: ContentElement }) {
	const result = useQueueSelector((q) => q.getResult(element.id));
	const job = useGenerationJob(element.id);
	const { outputKind } = CONTENT_TYPES[element.type];
	const url = getPrimaryUrl(result, outputKind);
	const generating = job?.state === "generating";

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
