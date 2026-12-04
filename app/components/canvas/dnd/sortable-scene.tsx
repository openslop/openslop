import { RenderElementProps } from "slate-react";
import type { Scene } from "@/lib/canvas/types";
import { SceneContainer } from "../elements/scene-container";
import { useSceneNumber } from "../hooks/use-scene-number";
import { SortableItem } from "./sortable-item";

export function SortableScene({
	attributes,
	scene,
	children,
}: {
	attributes: RenderElementProps["attributes"];
	scene: Scene;
	children: React.ReactNode;
}) {
	const sceneNumber = useSceneNumber(scene.id);
	return (
		<SortableItem
			sceneId={scene.id}
			sortableType="scene"
			wrapperClassName="border-t border-border pt-3 mt-3 first:border-t-0 first:pt-0 first:mt-0"
			attributes={attributes}
			block={scene}
		>
			<SceneContainer
				attributes={attributes}
				scene={scene}
				sceneNumber={sceneNumber}
			>
				{children}
			</SceneContainer>
		</SortableItem>
	);
}
