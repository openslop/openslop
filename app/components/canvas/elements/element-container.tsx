import { type RenderElementProps, useSlateStatic } from "slate-react";
import { removeBlock } from "@/lib/canvas/editor-ops";
import {
	ownsModel,
	type ContentElement,
	type ContentType,
} from "@/lib/canvas/types";
import { DeleteButton } from "@/components/ui/delete-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { Separator } from "@/components/ui/separator";
import { MoreVertical } from "@/components/ui/icon";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { clamp, cn } from "@/lib/utils";
import { useIsPlayingElement } from "@/app/components/scene-selection/playing-elements-context";
import { useLayout } from "@/app/components/player/render-layout-context";
import { usePlayerControl } from "@/app/components/player/player-control-context";
import { toFrames } from "@/lib/render/frames";
import { findSequence } from "@/lib/render/sequences";
import { splitTextDirection } from "../utils/text-direction";
import { DragHandle } from "../dnd/sortable-actions";
import { OutputPreview } from "./output-preview";
import { DuplicateButton } from "./duplicate-button";
import { ModelAttribute } from "./attributes/model-attribute";
import {
	ElementGenerateButton,
	ElementStaleIndicator,
} from "./generate-button";
import { ElementHistoryPopover } from "./element-history-popover";
import { HeaderIconButton } from "./header-icon-button";
import { HeaderResetEditsButton } from "./reset-edits-button";
import { GenerateControlsProvider } from "./generate-controls-context";
import { FlatGenerationSettings, LayoutSettingsMenu } from "./element-settings";
import { ElementPrompt } from "./element-input";
import { ELEMENT_CONFIGS } from "./element-configs";
import { AddMediaButton } from "./element-media-picker";
import { ElementTypeIcon } from "./element-type-icon";
import { REVEAL_ON_HOVER } from "./reveal-on-hover";
import { isSurfaceClick } from "./surface-click";

interface ElementContainerProps {
	attributes: RenderElementProps["attributes"];
	element: ContentElement;
	children: React.ReactNode;
}

/** Below 768px the header's tools move behind More actions, leaving the settings room. */
const TOOLS_FOLD = {
	out: "@max-3xl/header:hidden",
	folded: "hidden @max-3xl/header:flex",
};

type SidewaysRoom = Pick<
	HTMLElement,
	"scrollLeft" | "scrollWidth" | "clientWidth"
>;

/** Where a mostly vertical wheel moves a sideways row, or null to let the page scroll. */
export function sidewaysScrollLeft(
	{ scrollLeft, scrollWidth, clientWidth }: SidewaysRoom,
	{ deltaX, deltaY }: Pick<WheelEvent, "deltaX" | "deltaY">,
): number | null {
	if (Math.abs(deltaY) <= Math.abs(deltaX)) return null;
	const next = clamp(scrollLeft + deltaY, 0, scrollWidth - clientWidth);
	return Math.abs(next - scrollLeft) < 1 ? null : next;
}

/** A mouse wheel only scrolls down, so over the settings it scrolls them sideways. */
function scrollSidewaysOnWheel(row: HTMLDivElement | null) {
	if (!row) return;
	const onWheel = (event: WheelEvent) => {
		const next = sidewaysScrollLeft(row, event);
		if (next === null) return;
		event.preventDefault();
		row.scrollLeft = next;
	};
	row.addEventListener("wheel", onWheel, { passive: false });
	return () => row.removeEventListener("wheel", onWheel);
}

export function ElementContainer({
	attributes,
	children,
	element,
}: ElementContainerProps) {
	const config = ELEMENT_CONFIGS[element.type];
	const { dir, nodeAttributes } = splitTextDirection(attributes);
	const playing = useIsPlayingElement(element.id);

	return (
		<GenerateControlsProvider element={element}>
			<div
				data-element-id={element.id}
				{...nodeAttributes}
				className={cn(
					"group/card @container/element relative flex min-h-29 animate-fadeInUp gap-2 rounded-md border border-border bg-element-card p-2 @max-lg/canvas:flex-col",
					playing && "composer-outline",
				)}
			>
				<SeekSurface
					elementId={element.id}
					className="group/tile relative w-44 shrink-0 self-start select-none @max-lg/canvas:w-full"
				>
					<OutputPreview outputKind={config.outputKind} name={config.label} />
					<TileOverlay type={element.type} />
				</SeekSurface>
				<div className="@container/header flex min-w-0 flex-1 flex-col gap-1">
					<SeekSurface
						elementId={element.id}
						className="flex min-h-7 shrink-0 items-center gap-1.5 select-none"
					>
						{config.lead && <config.lead element={element} />}
						<div
							ref={scrollSidewaysOnWheel}
							className="scrollbar-hidden scroll-fade-x -m-0.5 flex min-w-0 items-center gap-1.5 overflow-x-auto p-0.5 *:shrink-0"
						>
							{ownsModel(element.type) && (
								<ModelAttribute element={element} label="Model" />
							)}
							<FlatGenerationSettings element={element} />
						</div>
						<ElementStaleIndicator />
						<HeaderResetEditsButton />
						<div
							className={cn(
								"ml-auto flex h-7 items-center gap-0.5",
								REVEAL_ON_HOVER.card,
							)}
						>
							<ElementTools element={element} />
							<Separator orientation="vertical" className="mx-1 h-4" />
							<AddMediaButton look="icon" />
							{config.actions?.map((Action, index) => (
								<Action key={index} element={element} />
							))}
							<ElementGenerateButton look="icon" />
						</div>
					</SeekSurface>
					<ElementPrompt element={element} dir={dir}>
						{children}
					</ElementPrompt>
				</div>
			</div>
		</GenerateControlsProvider>
	);
}

/** Reads the layout here, so a new layout re-renders this div and not the card. */
function SeekSurface({
	elementId,
	className,
	children,
}: {
	elementId: string;
	className: string;
	children: React.ReactNode;
}) {
	const { layout } = useLayout();
	const { jumpTo } = usePlayerControl();
	const sequence = findSequence(layout, elementId);

	const seekToElement = ({
		currentTarget,
		target,
	}: React.MouseEvent<HTMLDivElement>) => {
		if (sequence && isSurfaceClick(currentTarget, target))
			jumpTo(toFrames(sequence.start, layout.fps));
	};

	return (
		<div
			contentEditable={false}
			className={cn(className, sequence && "cursor-pointer")}
			onClick={seekToElement}
		>
			{children}
		</div>
	);
}

function ElementTools({ element }: { element: ContentElement }) {
	const editor = useSlateStatic();
	const tools = (
		<>
			<LayoutSettingsMenu element={element} />
			{ELEMENT_CONFIGS[element.type].tools?.map((Tool, index) => (
				<Tool key={index} element={element} />
			))}
			<ElementHistoryPopover elementId={element.id} />
			<DuplicateButton element={element} />
			<DeleteButton
				ariaLabel="Delete element"
				size="sm"
				onMouseDown={keepFocus}
				onClick={() => removeBlock(editor, element.id)}
			/>
		</>
	);
	return (
		<>
			<div className={cn("flex items-center gap-0.5", TOOLS_FOLD.out)}>
				{tools}
			</div>
			<Popover>
				<PopoverTrigger asChild>
					<HeaderIconButton label="More actions" className={TOOLS_FOLD.folded}>
						<MoreVertical />
					</HeaderIconButton>
				</PopoverTrigger>
				<PopoverContent
					align="end"
					aria-label="More actions"
					className="flex w-auto min-w-0 items-center gap-0.5 p-1"
				>
					{tools}
				</PopoverContent>
			</Popover>
		</>
	);
}

function TileOverlay({ type }: { type: ContentType }) {
	return (
		<>
			<div
				role="img"
				aria-label={ELEMENT_CONFIGS[type].label}
				className="absolute top-1 left-1 z-30 rounded-md bg-element-card"
			>
				<ElementTypeIcon type={type} iconSize="header" />
			</div>
			<div
				className={`absolute top-1/2 left-1 z-30 -translate-y-1/2 rounded-md bg-element-card ${REVEAL_ON_HOVER.tile}`}
			>
				<DragHandle />
			</div>
		</>
	);
}
