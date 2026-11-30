"use client";

import TextareaAutosize from "react-textarea-autosize";
import { useRef, useState } from "react";
import {
	CornerDownLeft,
	Lightbulb,
	Plus,
	SquareFilled,
} from "@/components/ui/icon";
import { keepFocus } from "@/components/ui/keep-focus";
import { MediaPicker } from "@/app/components/canvas/elements/media-picker";
import {
	ModelSelect,
	ModelSelectTrigger,
} from "@/app/components/models/model-select";
import { useDefaultModels } from "@/lib/connectors/use-default-models";
import {
	resolveMediaAttachments,
	withMediaNudge,
	type MediaAttachment,
} from "@/lib/project/media-nudge";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { useProject } from "@/lib/project/use-project";
import { UploadKindSchema } from "@/lib/upload/upload-files";
import { pickOther } from "@/lib/utils";
import { PanelCard } from "../canvas/panel/panel-card";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { useSloppy } from "./sloppy-provider";
import { WAIT_FOR_SLOPPY } from "./turn-display";
import { SUGGESTIONS } from "./suggestions";

function ModelPicker() {
	const model = useDefaultModels().llm;
	const updateModels = useProject((state) => state.updateModels);
	return (
		<ModelSelect
			type="llm"
			value={model}
			onChange={(llm) => updateModels({ llm })}
			side="top"
		>
			<ModelSelectTrigger model={model} label="Model" />
		</ModelSelect>
	);
}

function suggestionBlocker(sloppyBusy: boolean, hasOwnText: boolean) {
	if (sloppyBusy) return WAIT_FOR_SLOPPY;
	if (hasOwnText) return "Clear your message to get a suggestion";
	return null;
}

function SuggestionButton({
	onPick,
	blocker,
}: {
	onPick: () => void;
	blocker: string | null;
}) {
	return (
		<TooltipIconButton
			label={blocker ?? "Suggest a prompt"}
			ariaLabel="Suggest a prompt"
			variant="quiet"
			size="sm"
			unavailable={blocker !== null}
			onMouseDown={keepFocus}
			onClick={onPick}
		>
			<Lightbulb />
		</TooltipIconButton>
	);
}

export function SloppyComposer() {
	const { send, stop, loading } = useSloppy();
	const store = useProjectStoreHandle();
	const [attached, setAttached] = useState<MediaAttachment[]>([]);
	const [value, setValue] = useState("");
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const hasText = value.trim().length > 0;
	const showsSuggestion = SUGGESTIONS.includes(value);

	const suggest = () => {
		setValue(pickOther(SUGGESTIONS, value));
		textareaRef.current?.focus();
	};
	const attach = (urls: string[]) =>
		setAttached((current) => [
			...current,
			...resolveMediaAttachments(store.getState().media, urls),
		]);

	const submit = () => {
		if (!hasText || loading) return;
		setValue("");
		send(withMediaNudge(value, attached));
		setAttached([]);
	};

	return (
		<PanelCard>
			<TextareaAutosize
				ref={textareaRef}
				name="message"
				autoComplete="off"
				aria-label="Message Sloppy"
				value={value}
				onChange={(event) => setValue(event.target.value)}
				onKeyDown={(event) => {
					if (event.key === "Enter" && !event.shiftKey) {
						event.preventDefault();
						submit();
					}
				}}
				placeholder="Write or change the script…"
				className="max-h-40 w-full resize-none overflow-y-auto bg-transparent font-body text-label text-panel-fg caret-accent outline-none placeholder:text-muted-foreground focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring/30"
			/>
			<div className="flex items-center justify-between gap-2">
				<div className="flex min-w-0 items-center gap-1">
					<ModelPicker />
					<SuggestionButton
						onPick={suggest}
						blocker={suggestionBlocker(loading, hasText && !showsSuggestion)}
					/>
					<MediaPicker kinds={UploadKindSchema.options} onPickMany={attach}>
						<TooltipIconButton
							label="Add media"
							variant="quiet"
							size="sm"
							onMouseDown={keepFocus}
						>
							<Plus />
						</TooltipIconButton>
					</MediaPicker>
				</div>
				{loading ? (
					<TooltipIconButton label="Stop Sloppy" onClick={stop}>
						<SquareFilled />
					</TooltipIconButton>
				) : (
					<TooltipIconButton
						label={hasText ? "Send to Sloppy" : "Type a message first"}
						ariaLabel="Send to Sloppy"
						onClick={submit}
						unavailable={!hasText}
					>
						<CornerDownLeft />
					</TooltipIconButton>
				)}
			</div>
		</PanelCard>
	);
}
