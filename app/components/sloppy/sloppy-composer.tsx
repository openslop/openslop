"use client";

import TextareaAutosize from "react-textarea-autosize";
import { useRef, useState } from "react";
import { useStore } from "zustand";
import {
	CornerDownLeft,
	Hourglass,
	Lightbulb,
	Plus,
	SquareFilled,
	X,
} from "@/components/ui/icon";
import { keepFocus } from "@/components/ui/keep-focus";
import {
	MediaPickerPopover,
	useMediaPicker,
} from "@/app/components/canvas/elements/media-picker";
import { TextModelSelect } from "@/app/components/models/text-model-select";
import { withMediaNudge } from "@/lib/project/media-nudge";
import { useProject } from "@/lib/project/use-project";
import { UploadKindSchema } from "@/lib/upload/upload-files";
import { pickOther } from "@/lib/utils";
import { PanelCard } from "../canvas/panel/panel-card";
import {
	AssetStrip,
	AssetStripUploading,
} from "../canvas/elements/asset-strip";
import { LibraryMediaTile } from "../canvas/elements/asset-tiles";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { useSloppy } from "./sloppy-provider";

/** Each must be answerable by a tool in the registry, in under ~9 plain words. */
const SUGGESTIONS = [
	"Make every video element long enough for its words",
	"Make each scene about 5 seconds long",
	"Tell me how to make this video better",
	"Make this video more fun to watch",
	"End every third scene on a cliffhanger",
	"Match the caption style to the mood",
];

function sendBlocker(hasText: boolean, uploading: boolean) {
	if (uploading) return "Wait for the upload to finish";
	if (!hasText) return "Type a message first";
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
			unavailable={blocker !== null}
			onMouseDown={keepFocus}
			onClick={onPick}
		>
			<Lightbulb />
		</TooltipIconButton>
	);
}

function QueuedMessages() {
	const { queue } = useSloppy();
	const queued = useStore(queue);
	if (queued.length === 0) return null;
	return (
		<PanelCard title="Queued" icon={Hourglass}>
			<ul className="flex max-h-40 flex-col gap-1 overflow-y-auto">
				{queued.map((message, index) => (
					<li key={index} className="flex items-start gap-2">
						<p className="min-w-0 flex-1 py-1 text-label wrap-break-word whitespace-pre-wrap text-muted-foreground">
							{message.text}
						</p>
						<TooltipIconButton
							label="Remove from queue"
							variant="quiet"
							size="sm"
							onClick={() =>
								queue.setState(
									queued.filter((other) => other !== message),
									true,
								)
							}
						>
							<X />
						</TooltipIconButton>
					</li>
				))}
			</ul>
		</PanelCard>
	);
}

export function SloppyComposer() {
	const { send, stop, loading } = useSloppy();
	const [attached, setAttached] = useState<string[]>([]);
	const attachedMedia = useProject((state) => state.media).filter((item) =>
		attached.includes(item.url),
	);
	const [value, setValue] = useState("");
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const hasText = value.trim().length > 0;
	const showsSuggestion = SUGGESTIONS.includes(value);

	const suggest = () => {
		setValue(pickOther(SUGGESTIONS, value));
		textareaRef.current?.focus();
	};
	const picker = useMediaPicker({
		kinds: UploadKindSchema.options,
		onPickMany: (urls) => setAttached((current) => [...current, ...urls]),
	});
	const blocker = sendBlocker(hasText, picker.upload.uploading.length > 0);

	const sendLabel = loading ? "Queue for Sloppy" : "Send to Sloppy";

	const submit = () => {
		if (blocker) return;
		setValue("");
		send(withMediaNudge(value, attachedMedia));
		setAttached([]);
	};

	return (
		<div className="flex flex-col gap-3">
			<QueuedMessages />
			<PanelCard {...picker.upload.dropZoneProps}>
				<AssetStrip label="Attached media" size="sm">
					{attachedMedia.map((item) => (
						<li key={item.url}>
							<LibraryMediaTile
								item={item}
								onRemove={() =>
									setAttached((current) =>
										current.filter((url) => url !== item.url),
									)
								}
								removeFrom="message"
							/>
						</li>
					))}
					<AssetStripUploading count={picker.upload.uploading.length} />
				</AssetStrip>
				<TextareaAutosize
					ref={textareaRef}
					name="message"
					autoComplete="off"
					aria-label="Message Sloppy"
					value={value}
					onChange={(event) => setValue(event.target.value)}
					onKeyDown={(event) => {
						if (
							event.key === "Enter" &&
							!event.shiftKey &&
							!event.nativeEvent.isComposing
						) {
							event.preventDefault();
							submit();
						}
					}}
					placeholder="Write or change the script…"
					className="max-h-40 w-full resize-none overflow-y-auto bg-transparent font-body text-label text-panel-fg caret-accent outline-none placeholder:text-muted-foreground focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring/30"
				/>
				<div className="flex items-center justify-between gap-2">
					<div className="flex min-w-0 items-center gap-1">
						<MediaPickerPopover picker={picker}>
							<TooltipIconButton label="Add media" onMouseDown={keepFocus}>
								<Plus />
							</TooltipIconButton>
						</MediaPickerPopover>
						<TextModelSelect side="top" />
						<SuggestionButton
							onPick={suggest}
							blocker={
								hasText && !showsSuggestion
									? "Clear your message to get a suggestion"
									: null
							}
						/>
					</div>
					<div className="flex items-center gap-1">
						{(!loading || hasText) && (
							<TooltipIconButton
								label={blocker ?? sendLabel}
								ariaLabel={sendLabel}
								onClick={submit}
								unavailable={blocker !== null}
							>
								<CornerDownLeft />
							</TooltipIconButton>
						)}
						{loading && (
							<TooltipIconButton label="Stop Sloppy" onClick={stop}>
								<SquareFilled />
							</TooltipIconButton>
						)}
					</div>
				</div>
			</PanelCard>
		</div>
	);
}
