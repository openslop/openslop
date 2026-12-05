import { RenderElementProps } from "slate-react";
import {
	ownsModel,
	type ContentElement,
	type ContentType,
} from "@/lib/canvas/types";
import { Separator } from "@/components/ui/separator";
import { IconButton } from "@/components/ui/icon-button";
import { MoreVertical } from "@/components/ui/icon";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useIsPlayingElement } from "@/app/components/scene-selection/playing-elements-context";
import { useLayout } from "@/app/components/player/render-layout-context";
import { usePlayerScrub } from "@/app/components/player/use-player-scrub";
import { elementStartFrame } from "./seek-to-element";
import { splitTextDirection } from "../utils/text-direction";
import { DragHandle } from "../dnd/sortable-actions";
import { OutputPreview } from "./output-preview";
import { DeleteButton } from "./delete-button";
import { DuplicateButton } from "./duplicate-button";
import { ModelAttribute } from "./attributes/model-attribute";
import {
	ElementGenerateButton,
	ElementStaleIndicator,
} from "./generate-button";
import { ElementHistoryPopover } from "./element-history-popover";
import { ResetEditsButton } from "./reset-edits-button";
import { GenerateControlsProvider } from "./generate-controls-context";
import { ElementSettings } from "./element-settings";
import { ElementPrompt } from "./element-input";
import { ELEMENT_CONFIGS } from "./element-configs";
import { AddMediaButton } from "./element-media-picker";
import { ElementTypeIcon } from "./element-type-icon";
import { REVEAL_ON_HOVER } from "./reveal-on-hover";

interface ElementContainerProps {
	attributes: RenderElementProps["attributes"];
	element: ContentElement;
	children: React.ReactNode;
}

export function ElementContainer({
	attributes,
	children,
	element,
}: ElementContainerProps) {
	const config = ELEMENT_CONFIGS[element.type];
	const { dir, nodeAttributes } = splitTextDirection(attributes);
	const playing = useIsPlayingElement(element.id);
	const { layout } = useLayout();
	const scrub = usePlayerScrub();

	// Clicking the card seeks the player (and so the timeline playhead) to the
	// element's start, the reverse of what clicking a clip does (#1693). Buttons,
	// menus and popovers keep their own clicks, and clicking into the prompt keeps
	// placing the caret. An element with nothing generated has no sequence, so the
	// click does nothing extra; jumpTo keeps the player in whatever state it was.
	const seekToElementStart = (event: React.MouseEvent<HTMLDivElement>) => {
		if (
			event.target instanceof Element &&
			event.target.closest(
				'button, a, input, textarea, select, [contenteditable="true"], [role="button"], [role="menu"], [data-radix-popper-content-wrapper]',
			)
		) {
			return;
		}
		const frame = elementStartFrame(element.id, layout);
		if (frame === null) return;
		scrub.jumpTo(frame);
	};

	return (
		<GenerateControlsProvider element={element}>
			<div
				data-element-id={element.id}
				onClick={seekToElementStart}
				{...nodeAttributes}
				className={cn(
					"group/card @container/element relative flex min-h-29 animate-fadeInUp gap-2 rounded-md border border-border bg-element-card p-2 @max-lg/canvas:flex-col",
					playing && "composer-outline",
				)}
			>
				<div
					className="group/tile relative w-44 shrink-0 self-start select-none @max-lg/canvas:w-full"
					contentEditable={false}
				>
					<OutputPreview outputKind={config.outputKind} name={config.label} />
					<TileOverlay type={element.type} />
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<div
						className="flex min-h-7 shrink-0 flex-wrap items-center gap-1.5 select-none"
						contentEditable={false}
					>
						{config.lead && <config.lead element={element} />}
						{ownsModel(element.type) && (
							<ModelAttribute
								element={element}
								label="Model"
								className="text-label-xs"
							/>
						)}
						<ElementStaleIndicator />
						<div
							className={cn(
								"ml-auto flex h-7 items-center gap-0.5",
								REVEAL_ON_HOVER.card,
							)}
						>
							<ElementTools element={element} />
							<Separator orientation="vertical" className="mx-1 h-4" />
							<ResetEditsButton look="icon" />
							<AddMediaButton look="icon" />
							{config.actions?.map((Action, index) => (
								<Action key={index} element={element} />
							))}
							<ElementGenerateButton look="icon" />
						</div>
					</div>
					<ElementPrompt element={element} dir={dir}>
						{children}
					</ElementPrompt>
				</div>
			</div>
		</GenerateControlsProvider>
	);
}

function ElementTools({ element }: { element: ContentElement }) {
	const tools = (
		<>
			<ElementSettings element={element} />
			{ELEMENT_CONFIGS[element.type].tools?.map((Tool, index) => (
				<Tool key={index} element={element} />
			))}
			<ElementHistoryPopover elementId={element.id} />
			<DuplicateButton element={element} />
			<DeleteButton element={element} />
		</>
	);
	return (
		<>
			<div className="flex items-center gap-0.5 @max-xs/element:hidden">
				{tools}
			</div>
			<Popover>
				<SimpleTooltip label="More actions">
					<PopoverTrigger asChild>
						<IconButton
							ariaLabel="More actions"
							size="sm"
							className="hidden @max-xs/element:flex"
						>
							<MoreVertical />
						</IconButton>
					</PopoverTrigger>
				</SimpleTooltip>
				<PopoverContent
					align="end"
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
