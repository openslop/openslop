import { RenderElementProps } from "slate-react";
import {
	ownsModel,
	type ContentElement,
	type ContentType,
} from "@/lib/canvas/types";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
	PLAYING_ELEMENT_CLASS,
	useIsPlayingElement,
} from "@/app/components/scene-selection/playing-elements-context";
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

	return (
		<GenerateControlsProvider element={element}>
			<div
				data-element-id={element.id}
				{...nodeAttributes}
				className={cn(
					"group/card @container/element relative flex min-h-29 animate-fadeInUp gap-3 rounded-xl border border-border bg-element-card p-2 @max-md/canvas:flex-col",
					playing && PLAYING_ELEMENT_CLASS,
				)}
			>
				<div
					className="group/tile relative w-44 shrink-0 select-none @max-md/canvas:w-full"
					contentEditable={false}
				>
					<OutputPreview outputKind={config.outputKind} name={config.label} />
					<OutputFace type={element.type} />
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-2">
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
								"ml-auto flex h-full items-center gap-0.5",
								REVEAL_ON_HOVER.card,
							)}
						>
							<ElementSettings element={element} />
							{config.tools?.map((Tool, index) => (
								<Tool key={index} element={element} />
							))}
							<ElementHistoryPopover elementId={element.id} />
							<DuplicateButton element={element} />
							<DeleteButton element={element} />
							<div className="flex self-stretch px-1 py-1.5">
								<Separator orientation="vertical" />
							</div>
							<ResetEditsButton look="icon" />
							<AddMediaButton look="icon" />
							{config.actions?.map((Action, index) => (
								<Action key={index} element={element} />
							))}
							<ElementGenerateButton />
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

function OutputFace({ type }: { type: ContentType }) {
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
