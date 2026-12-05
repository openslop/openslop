import { RenderElementProps } from "slate-react";
import type { Scene } from "@/lib/canvas/types";
import { useSceneSegment } from "@/app/components/player/render-layout-context";
import { sceneLabel } from "@/lib/canvas/constants";
import { useSceneNumber } from "../hooks/use-scene-number";
import { PlayFromHereButton } from "./play-from-here-button";
import { REVEAL_ON_HOVER } from "./reveal-on-hover";
import { SceneDeleteButton } from "./scene-delete-button";
import { SceneGenerateButton } from "./scene-generate-button";
import { SceneTimestamp } from "./scene-timestamp";

function SceneHeader({ scene }: { scene: Scene }) {
	const sceneNumber = useSceneNumber(scene.id);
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
	return (
		<div
			{...attributes}
			data-scene-id={scene.id}
			className="group/scene mb-3 border-b border-border py-2 pb-5 last:mb-0 last:border-b-0 last:pb-2"
		>
			<SceneHeader scene={scene} />
			{children}
		</div>
	);
}
