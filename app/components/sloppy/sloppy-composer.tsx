"use client";

import TextareaAutosize from "react-textarea-autosize";
import { useRef, useState } from "react";
import {
	CornerDownLeft,
	Lightbulb,
	Lightning,
	LightningFilled,
	Plus,
	SquareFilled,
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
import { WAIT_FOR_SLOPPY } from "./turn-display";

/** Each must be answerable by a tool in the registry, in under ~9 plain words. */
const SUGGESTIONS = [
	"Make every video element long enough for its words",
	"Make each scene about 5 seconds long",
	"Tell me how to make this video better",
	"Make this video more fun to watch",
	"End every third scene on a cliffhanger",
	"Match the caption style to the mood",
];

function YoloToggle() {
	const yoloMode = useProject((state) => state.yoloMode);
	const setYoloMode = useProject((state) => state.setYoloMode);
	return (
		<TooltipIconButton
			label={
				yoloMode
					? "YOLO mode is on: what Sloppy writes generates right away"
					: "YOLO mode: generate what Sloppy writes right away"
			}
			ariaLabel="YOLO mode"
			aria-pressed={yoloMode}
			onMouseDown={keepFocus}
			onClick={() => setYoloMode(!yoloMode)}
		>
			{yoloMode ? <LightningFilled /> : <Lightning />}
		</TooltipIconButton>
	);
}

function suggestionBlocker(sloppyBusy: boolean, hasOwnText: boolean) {
	if (sloppyBusy) return WAIT_FOR_SLOPPY;
	if (hasOwnText) return "Clear your message to get a suggestion";
	return null;
}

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

	const submit = () => {
		if (blocker || loading) return;
		setValue("");
		send(withMediaNudge(value, attachedMedia));
		setAttached([]);
	};

	return (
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
					<YoloToggle />
					<SuggestionButton
						onPick={suggest}
						blocker={suggestionBlocker(loading, hasText && !showsSuggestion)}
					/>
				</div>
				{loading ? (
					<TooltipIconButton label="Stop Sloppy" onClick={stop}>
						<SquareFilled />
					</TooltipIconButton>
				) : (
					<TooltipIconButton
						label={blocker ?? "Send to Sloppy"}
						ariaLabel="Send to Sloppy"
						onClick={submit}
						unavailable={blocker !== null}
					>
						<CornerDownLeft />
					</TooltipIconButton>
				)}
			</div>
		</PanelCard>
	);
}
