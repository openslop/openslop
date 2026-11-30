import { Children, useMemo } from "react";
import { RenderElementProps } from "slate-react";
import {
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Scene } from "@/lib/canvas/types";
import { useSceneSegment } from "@/app/components/player/render-layout-context";
import { isForeground } from "@/lib/canvas/guards";
import { sceneLabel } from "@/lib/canvas/constants";
import { ChevronDown, ChevronRight } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { useDropIndex } from "../dnd/drag-transfer-context";
import { useSceneCollapsed, useViewMode } from "../view-mode-context";
import { ForegroundPreview } from "./foreground-preview";
import { PlayFromHereButton } from "./play-from-here-button";
import { SceneDeleteButton } from "./scene-delete-button";
import { SceneGenerateButton } from "./scene-generate-button";
import { SceneTimestamp } from "./scene-timestamp";

const COLLAPSED_MAX_VISIBLE = 3;

const SCENE_FRAME_CLASS =
	"pr-3 py-2 transition-[box-shadow,background-color] duration-200";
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
	collapsed,
	scene,
}: {
	sceneNumber: number;
	collapsed: boolean;
	scene: Scene;
}) {
	const segment = useSceneSegment(scene);
	const { toggle } = useViewMode();
	const Icon = collapsed ? ChevronRight : ChevronDown;
	return (
		<div
			className="flex items-center gap-1 select-none text-badge text-muted-foreground font-medium mb-2 h-5"
			contentEditable={false}
		>
			<IconButton
				ariaLabel={collapsed ? "Expand scene" : "Collapse scene"}
				size="sm"
				variant="quiet"
				className="ml-1 opacity-0 transition-opacity duration-200 group-hover/collapsible:opacity-100 focus-visible:opacity-100"
				onClick={() => toggle(scene.id)}
			>
				<Icon />
			</IconButton>
			{sceneLabel(sceneNumber)}
			{segment && (
				<SceneTimestamp start={segment.start} duration={segment.duration} />
			)}
			<div className="ml-auto flex items-center gap-1 p-1 opacity-0 group-hover/collapsible:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
				<SceneGenerateButton scene={scene} />
				<PlayFromHereButton scene={scene} />
				<SceneDeleteButton scene={scene} />
			</div>
		</div>
	);
}

function CollapsedScene({
	attributes,
	scene,
	sceneNumber,
	children,
}: SceneProps) {
	const dropPadding = useDropPadding(scene);

	const foregroundElement = scene.children.find(isForeground);

	const childArray = Children.toArray(children);
	const overflowCount = Math.max(0, childArray.length - COLLAPSED_MAX_VISIBLE);

	return (
		<div
			{...attributes}
			data-scene-id={scene.id}
			className={`group/collapsible relative h-32 ${SCENE_FRAME_CLASS}`}
			style={dropPadding}
		>
			<div className="relative z-1 flex flex-col h-full">
				{/* Pull the header back over the drag-handle gutter so it lines up
				    with the expanded header instead of shifting right. */}
				<div className="-ml-[34px]">
					<SceneHeader sceneNumber={sceneNumber} collapsed scene={scene} />
				</div>
				<div className="flex flex-col gap-0.5 flex-1 min-h-0 overflow-hidden transition-all duration-300 ease-out motion-reduce:transition-none">
					{childArray.slice(0, COLLAPSED_MAX_VISIBLE)}
					{overflowCount > 0 && (
						<div className="hidden">
							{childArray.slice(COLLAPSED_MAX_VISIBLE)}
						</div>
					)}
				</div>
				{overflowCount > 0 && (
					<span
						className="text-badge text-muted-foreground pl-1 select-none shrink-0 text-left"
						contentEditable={false}
					>
						+{overflowCount} more
					</span>
				)}
			</div>
			{foregroundElement && (
				<div
					className="absolute right-0 top-0 bottom-0 w-32 select-none"
					contentEditable={false}
				>
					<ForegroundPreview element={foregroundElement} />
				</div>
			)}
		</div>
	);
}

function ExpandedScene({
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
			className={`group/collapsible ${SCENE_FRAME_CLASS}`}
			style={dropPadding}
		>
			<div className="relative z-1">
				<SceneHeader
					sceneNumber={sceneNumber}
					collapsed={false}
					scene={scene}
				/>
				<SortableContext
					items={childIds}
					strategy={verticalListSortingStrategy}
				>
					{children}
				</SortableContext>
			</div>
		</div>
	);
}

export function SceneContainer(props: SceneProps) {
	return useSceneCollapsed(props.scene.id) ? (
		<CollapsedScene {...props} />
	) : (
		<ExpandedScene {...props} />
	);
}
