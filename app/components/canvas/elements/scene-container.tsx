import { useMemo } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { RenderElementProps } from "slate-react";
import type { DragData } from "@/lib/canvas/drag-ops";
import type { Scene } from "@/lib/canvas/types";
import { useSceneSegment } from "@/app/components/player/render-layout-context";
import { sceneLabel } from "@/lib/canvas/constants";
import { useDropIndex } from "../dnd/drag-transfer-context";
import { useSceneNumber } from "../hooks/use-scene-number";
import { PlayFromHereButton } from "./play-from-here-button";
import { REVEAL_ON_HOVER } from "./reveal-on-hover";
import { SceneDeleteButton } from "./scene-delete-button";
import { SceneGenerateButton } from "./scene-generate-button";
import { SceneTimestamp } from "./scene-timestamp";

/** Opens a gap at the end of the scene while a cross-scene drag would land there. */
function useDropPadding(scene: Scene): React.CSSProperties {
	const dropIndex = useDropIndex(scene.id);
	return {
		paddingBottom:
			dropIndex !== null && dropIndex >= scene.children.length
				? "3rem"
				: undefined,
		transition: "padding-bottom 200ms ease",
	};
}

function SceneHeader({
	scene,
	sceneNumber,
}: {
	scene: Scene;
	sceneNumber: number;
}) {
	const segment = useSceneSegment(scene);
	return (
		<div
			className="mb-2 flex h-5 items-center gap-1 text-badge font-medium text-muted-foreground select-none"
			contentEditable={false}
		>
			{sceneLabel(sceneNumber)}
			{segment && (
				<SceneTimestamp start={segment.start} duration={segment.duration} />
			)}
			<div
				className={`ml-auto flex items-center gap-1 p-1 [content-visibility:auto] ${REVEAL_ON_HOVER.scene}`}
			>
				<SceneDeleteButton scene={scene} />
				<PlayFromHereButton scene={scene} />
				<SceneGenerateButton scene={scene} />
			</div>
		</div>
	);
}

export function SceneContainer({
	attributes,
	scene,
	children,
}: {
	attributes: RenderElementProps["attributes"];
	scene: Scene;
	children: React.ReactNode;
}) {
	const sceneNumber = useSceneNumber(scene.id);
	// dnd-kit compares items by reference and skips the shift animation when they change.
	const cardIds = useMemo(
		() => scene.children.map((card) => card.id),
		[scene.children],
	);
	const { setNodeRef } = useDroppable({
		id: scene.id,
		data: { sceneId: scene.id } satisfies DragData,
	});
	return (
		<div
			{...attributes}
			data-scene-id={scene.id}
			className="group/scene border-b border-border last:border-b-0"
		>
			<div
				ref={setNodeRef}
				style={useDropPadding(scene)}
				className={`${sceneNumber === 1 ? "pt-2" : "pt-3"} pb-3 group-last/scene:pb-2`}
			>
				<SceneHeader scene={scene} sceneNumber={sceneNumber} />
				<SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
					{children}
				</SortableContext>
			</div>
		</div>
	);
}
