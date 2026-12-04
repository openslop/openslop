import { useMemo } from "react";
import { RenderElementProps } from "slate-react";
import {
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Scene } from "@/lib/canvas/types";
import { useSceneSegment } from "@/app/components/player/render-layout-context";
import { sceneLabel } from "@/lib/canvas/constants";
import { useDropIndex } from "../dnd/drag-transfer-context";
import { DragHandle } from "../dnd/sortable-actions";
import { PlayFromHereButton } from "./play-from-here-button";
import { REVEAL_ON_HOVER } from "./reveal-on-hover";
import { SceneDeleteButton } from "./scene-delete-button";
import { SceneGenerateButton } from "./scene-generate-button";
import { SceneTimestamp } from "./scene-timestamp";

interface SceneProps {
	attributes: RenderElementProps["attributes"];
	scene: Scene;
	/** Resolved by whoever mounts the scene. */
	sceneNumber: number;
	children: React.ReactNode;
}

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
	sceneNumber,
	scene,
}: {
	sceneNumber: number;
	scene: Scene;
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
				className={`ml-auto flex items-center gap-1 p-1 ${REVEAL_ON_HOVER.scene}`}
			>
				<DragHandle chip />
				<SceneGenerateButton scene={scene} />
				<PlayFromHereButton scene={scene} />
				<SceneDeleteButton scene={scene} />
			</div>
		</div>
	);
}

export function SceneContainer({
	attributes,
	scene,
	sceneNumber,
	children,
}: SceneProps) {
	const dropPadding = useDropPadding(scene);
	const childIds = useMemo(
		() => scene.children.map((child) => child.id),
		[scene.children],
	);

	return (
		<div
			{...attributes}
			data-scene-id={scene.id}
			className="group/scene py-2 pr-3"
			style={dropPadding}
		>
			<SceneHeader sceneNumber={sceneNumber} scene={scene} />
			<SortableContext items={childIds} strategy={verticalListSortingStrategy}>
				{children}
			</SortableContext>
		</div>
	);
}
