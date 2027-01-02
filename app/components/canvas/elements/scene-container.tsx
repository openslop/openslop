import { useCallback, useMemo } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { type RenderElementProps, useSlateStatic } from "slate-react";
import { usePlayerControl } from "@/app/components/player/player-control-context";
import {
	useLayout,
	useSceneSegment,
} from "@/app/components/player/render-layout-context";
import { usePlaybackBlocker } from "@/app/components/player/use-playback-blocker";
import { Badge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/ui/delete-button";
import { Play } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { sceneLabel } from "@/lib/canvas/constants";
import { removeBlock } from "@/lib/canvas/editor-ops";
import type { Scene } from "@/lib/canvas/types";
import { toFrames } from "@/lib/render/frames";
import type { SceneSegment } from "@/lib/render/scene-segments";
import { formatRangeDuration, formatTimeRange } from "@/lib/render/timestamps";
import { useDropIndex } from "../dnd/drag-transfer-context";
import { useGenerateScope } from "../hooks/use-generate-scope";
import { useSceneNumber } from "../hooks/use-scene-number";
import { ElementActionButton } from "./element-action-button";
import { GenerateStatusIcon } from "./generate-status-icon";
import { REVEAL_ON_HOVER } from "./reveal-on-hover";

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

function SceneTimestamp({ start, duration }: SceneSegment) {
	return (
		<span className="ml-1.5 flex items-center gap-2 font-normal font-numeric">
			{formatTimeRange(start, duration)}
			<Badge variant="muted" size="inlineSm">
				{formatRangeDuration(start, duration)}
			</Badge>
		</span>
	);
}

function PlayFromHereButton({ segment }: { segment?: SceneSegment }) {
	const { layout } = useLayout();
	const { playFromFrame } = usePlayerControl();
	const playbackBlocker = usePlaybackBlocker();
	const blocker = segment ? playbackBlocker : "Generate scene to play";
	return (
		<TooltipIconButton
			label={blocker ?? "Play from here"}
			ariaLabel="Play from here"
			size="sm"
			chip
			unavailable={blocker !== null}
			onMouseDown={keepFocus}
			onClick={() => {
				if (segment) playFromFrame(toFrames(segment.start, layout.fps));
			}}
		>
			<Play />
		</TooltipIconButton>
	);
}

function SceneGenerateButton({ scene }: { scene: Scene }) {
	const select = useCallback(() => scene.children, [scene.children]);
	const { status, run, description } = useGenerateScope(select, "scene");
	return (
		<ElementActionButton
			icon={<GenerateStatusIcon state={status.state} />}
			label={description}
			look="icon"
			variant="generate"
			unavailable={status.state !== "pending"}
			onClick={run}
		/>
	);
}

function SceneHeader({
	scene,
	sceneNumber,
}: {
	scene: Scene;
	sceneNumber: number;
}) {
	const editor = useSlateStatic();
	const segment = useSceneSegment(scene);
	return (
		<div
			className="mb-2 flex h-5 items-center gap-1 text-badge font-medium text-muted-foreground select-none"
			contentEditable={false}
		>
			{sceneLabel(sceneNumber)}
			{segment && <SceneTimestamp {...segment} />}
			<div
				className={`ml-auto flex items-center gap-1 p-1 [content-visibility:auto] ${REVEAL_ON_HOVER.scene}`}
			>
				<DeleteButton
					ariaLabel="Delete scene"
					size="sm"
					chip
					onMouseDown={keepFocus}
					onClick={() => removeBlock(editor, scene.id)}
				/>
				<PlayFromHereButton segment={segment} />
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
	const { setNodeRef } = useDroppable({ id: scene.id });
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
