import { useDroppable } from "@dnd-kit/core";
import { RenderElementProps } from "slate-react";
import type { SortableData } from "@/lib/canvas/drag-ops";
import type { Scene } from "@/lib/canvas/types";
import { SceneContainer } from "../elements/scene-container";
import { useSceneNumber } from "../hooks/use-scene-number";
import { splitTextDirection } from "../utils/text-direction";

/** A scene takes dropped cards, appending them; scenes themselves don't move. */
export function DroppableScene({
	attributes,
	scene,
	children,
}: {
	attributes: RenderElementProps["attributes"];
	scene: Scene;
	children: React.ReactNode;
}) {
	const sceneNumber = useSceneNumber(scene.id);
	const { setNodeRef } = useDroppable({
		id: scene.id,
		data: { sceneId: scene.id } satisfies SortableData,
	});
	const { nodeAttributes } = splitTextDirection(attributes);
	return (
		<div
			{...nodeAttributes}
			className="border-b border-border pb-3 mb-3 last:border-b-0 last:pb-0 last:mb-0"
		>
			<div ref={setNodeRef}>
				<SceneContainer
					attributes={attributes}
					scene={scene}
					sceneNumber={sceneNumber}
				>
					{children}
				</SceneContainer>
			</div>
		</div>
	);
}
