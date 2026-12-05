"use client";

import TextareaAutosize from "react-textarea-autosize";
import { useRef } from "react";
import { useSlateSelector, useSlateStatic } from "slate-react";
import {
	CornerDownLeft,
	FilmSlate,
	Hourglass,
	LayersPlus,
	Lightbulb,
	Media,
	Palette,
	Proportions,
	RotateCcw,
	Translate,
	X,
} from "@/components/ui/icon";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { AddButton } from "@/components/ui/add-button";
import { useAssetEditors } from "@/app/components/canvas/elements/asset-edit-context";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { hasResettableAssets, resetProject } from "@/lib/project/reset-project";
import { toastWithUndo } from "@/lib/toast-with-undo";
import { TEMPLATES, type Template } from "@/lib/templates/templates";
import { templateBrief } from "@/lib/templates/template-brief";
import { useTemplate } from "@/lib/templates/use-template";
import { useProject } from "@/lib/project/use-project";
import {
	LANGUAGE_CHOICES,
	languageLabel,
	type LanguageChoice,
} from "@/lib/project/language";
import { useDefaultModels } from "@/lib/connectors/use-default-models";
import { ASPECT_RATIOS, type AspectRatio } from "@/lib/project/aspect-ratio";
import { useVideoSetting } from "@/lib/project/use-video-setting";
import {
	VIDEO_LENGTHS,
	videoLengthLabel,
	type VideoLength,
} from "@/lib/project/video-length";
import {
	VIDEO_FORMAT_CHOICES,
	videoFormatLabel,
	videoFormatSummary,
	type VideoFormat,
} from "@/lib/project/video-format";
import { useMediaUpload } from "@/lib/project/use-media-upload";
import { readyMedia } from "@/lib/project/media";
import { withMediaNudge } from "@/lib/project/media-nudge";
import { UploadKindSchema } from "@/lib/upload/upload-files";
import { pickOther } from "@/lib/utils";
import {
	AssetStrip,
	AssetStripArtStyle,
	AssetStripNamedAssets,
	AssetStripMedia,
	AssetStripReferences,
	AssetStripUploading,
} from "@/app/components/canvas/elements/asset-strip";
import { SettingPill, type SettingPillOption } from "./setting-pill";
import { IDEAS } from "./ideas";
import { ModelSelect, modelLabel } from "@/app/components/models/model-select";
import { ButtonMenuTrigger } from "@/components/ui/select-menu";
import { ProviderIcon } from "@/app/components/models/provider-icon";

const ASPECT_RATIO_OPTIONS: SettingPillOption<AspectRatio>[] =
	ASPECT_RATIOS.map((value) => ({ value, label: value }));

const VIDEO_LENGTH_OPTIONS: SettingPillOption<VideoLength>[] =
	VIDEO_LENGTHS.map((value) => ({ value, label: videoLengthLabel(value) }));

const VIDEO_FORMAT_OPTIONS: SettingPillOption<VideoFormat>[] =
	VIDEO_FORMAT_CHOICES.map((value) => ({
		value,
		label: videoFormatLabel(value),
		description: videoFormatSummary(value),
	}));

const LANGUAGE_OPTIONS: SettingPillOption<LanguageChoice>[] =
	LANGUAGE_CHOICES.map((value) => ({ value, label: languageLabel(value) }));

const PROMPT_LABEL = "Describe your slop or paste a script";

const TEMPLATE_OPTIONS: SettingPillOption<string>[] = TEMPLATES.map(
	({ id, name }) => ({ value: id, label: name }),
);

function AttachMenu({
	uploadMedia,
	uploading,
}: {
	uploadMedia: () => void;
	uploading: boolean;
}) {
	const { openCreateNamedAsset, editAsset } = useAssetEditors();
	const iconProps = { size: 14, className: "mr-1.5 text-foreground" };
	const items: ActionMenuItem[] = [
		{
			key: "media",
			label: "Upload media",
			icon: <Media {...iconProps} />,
			onSelect: uploadMedia,
		},
		{
			key: "asset",
			label: "Create asset",
			icon: <LayersPlus {...iconProps} />,
			onSelect: () => openCreateNamedAsset(),
		},
		{
			key: "art-style",
			label: "Set art style",
			icon: <Palette {...iconProps} />,
			onSelect: () => editAsset("asset_style"),
		},
	];

	return (
		<ActionMenu
			items={items}
			contentClassName="min-w-36 p-0.5"
			itemClassName="rounded-lg text-label-xs"
		>
			<AddButton label="Attach" disabled={uploading} />
		</ActionMenu>
	);
}

function TemplatePill({
	template,
	onRemove,
}: {
	template: Template;
	onRemove: () => void;
}) {
	return (
		<span
			className="relative inline-flex self-start shrink-0 items-center gap-1 overflow-hidden rounded-full py-0.5 pl-1 pr-2 font-body text-body text-foreground whitespace-nowrap sm:mt-px sm:self-auto"
			style={{ backgroundColor: template.color }}
		>
			<TooltipIconButton
				label="Remove template"
				shape="round"
				size="sm"
				onClick={onRemove}
			>
				<X />
			</TooltipIconButton>
			{template.promptPrefix}
		</span>
	);
}

function ResetButton({
	prompt,
	onPromptChange,
}: {
	prompt: string;
	onPromptChange: (value: string) => void;
}) {
	const editor = useSlateStatic();
	const store = useProjectStoreHandle();
	const hasAssets = useSlateSelector(({ children }) =>
		hasResettableAssets(children),
	);
	const hasMedia = useProject((state) => readyMedia(state.media).length > 0);
	if (!prompt.trim() && !hasAssets && !hasMedia) return null;
	const reset = () => {
		const restore = resetProject(editor, store);
		onPromptChange("");
		toastWithUndo("Reset the composer", () => {
			restore();
			onPromptChange(prompt);
		});
	};
	return (
		<TooltipIconButton
			label="Reset"
			onClick={reset}
			className="absolute top-1.5 right-4"
		>
			<RotateCcw />
		</TooltipIconButton>
	);
}

function submitBlocker(hasText: boolean, uploading: boolean) {
	if (uploading) return "Wait for the upload to finish";
	if (!hasText) return "Describe your slop first";
	return null;
}

interface ComposerCopilotProps {
	value: string;
	onValueChange: (value: string) => void;
	onSubmit: (brief: string) => void;
}

export default function ComposerCopilot({
	value,
	onValueChange,
	onSubmit,
}: ComposerCopilotProps) {
	const { template, applyTemplate, clearTemplate } = useTemplate();
	const aspectRatio = useVideoSetting("aspectRatio");
	const updateVideoSettings = useProject((state) => state.updateVideoSettings);
	const updateModels = useProject((state) => state.updateModels);
	const updateScriptSettings = useProject(
		(state) => state.updateScriptSettings,
	);
	const {
		length: videoLength,
		format: videoFormat,
		language,
	} = useProject((state) => state.scriptSettings);
	const model = useDefaultModels().llm;

	const store = useProjectStoreHandle();
	const media = useMediaUpload({
		kinds: UploadKindSchema.options,
		multiple: true,
	});
	const uploadingCount = media.uploading.length;
	const uploading = uploadingCount > 0;
	const hasText = value.trim().length > 0;
	const ideaBlocker =
		hasText && !IDEAS.includes(value)
			? "Clear your prompt to get an idea"
			: null;
	const blocker = submitBlocker(hasText, uploading);
	const textareaRef = useRef<HTMLTextAreaElement>(null);

	const handleSubmit = () => {
		if (blocker) return;
		onSubmit(
			withMediaNudge(
				templateBrief(template, value),
				readyMedia(store.getState().media),
			),
		);
	};

	const suggestIdea = () => {
		onValueChange(pickOther(IDEAS, value));
		textareaRef.current?.focus();
	};

	return (
		<div
			{...media.dropZoneProps}
			className="composer-beam relative w-full rounded-xl bg-card transition-shadow focus-within:shadow-elevation-5"
		>
			<div className="relative px-4 py-3">
				<ResetButton prompt={value} onPromptChange={onValueChange} />
				<div className="pr-10">
					<AssetStrip>
						<AssetStripArtStyle />
						<AssetStripNamedAssets />
						<AssetStripReferences />
						<AssetStripMedia />
						<AssetStripUploading count={uploadingCount} />
					</AssetStrip>
					<div className="flex flex-col gap-1 sm:flex-row sm:items-baseline">
						{template && (
							<TemplatePill template={template} onRemove={clearTemplate} />
						)}
						<TextareaAutosize
							ref={textareaRef}
							aria-label={PROMPT_LABEL}
							placeholder={template ? undefined : PROMPT_LABEL}
							value={value}
							onChange={(e) => onValueChange(e.target.value)}
							onKeyDown={(e) => {
								if ((e.metaKey || e.ctrlKey) && e.key === "Enter")
									handleSubmit();
							}}
							className="max-h-[40vh] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent font-body text-body text-foreground caret-accent placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:rounded-sm"
						/>
					</div>
				</div>
				<div className="flex items-center justify-between gap-2 pt-2">
					<div className="scrollbar-overlay flex min-w-0 items-center gap-1 overflow-x-auto mask-r-from-85% *:shrink-0 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:mask-none">
						{media.inputElement}
						<AttachMenu uploadMedia={media.openPicker} uploading={uploading} />
						<SettingPill
							name="Aspect ratio"
							icon={<Proportions />}
							value={aspectRatio}
							options={ASPECT_RATIO_OPTIONS}
							onChange={(next) => updateVideoSettings({ aspectRatio: next })}
						/>
						<SettingPill
							name="Format"
							icon={<FilmSlate />}
							value={videoFormat}
							options={VIDEO_FORMAT_OPTIONS}
							onChange={(next) => updateScriptSettings({ format: next })}
						/>
						<SettingPill
							name="Language"
							icon={<Translate />}
							value={language}
							options={LANGUAGE_OPTIONS}
							onChange={(next) => updateScriptSettings({ language: next })}
						/>
						<ModelSelect
							type="llm"
							tooltip="Model"
							value={model}
							onChange={(llm) => updateModels({ llm })}
						>
							<ButtonMenuTrigger
								icon={<ProviderIcon provider={model.provider} />}
								aria-label={`Model: ${modelLabel(model)}`}
							>
								{model.model}
							</ButtonMenuTrigger>
						</ModelSelect>
						<SettingPill
							name="Length"
							icon={<Hourglass />}
							value={videoLength}
							options={VIDEO_LENGTH_OPTIONS}
							onChange={(next) => updateScriptSettings({ length: next })}
						/>
						{template && (
							<SettingPill
								name="Template"
								className="relative overflow-hidden"
								style={{ backgroundColor: template.color }}
								value={template.id}
								options={TEMPLATE_OPTIONS}
								onChange={applyTemplate}
							/>
						)}
					</div>
					<div className="flex shrink-0 items-center gap-1">
						<TooltipIconButton
							label={ideaBlocker ?? "Suggest an idea"}
							ariaLabel="Suggest an idea"
							unavailable={ideaBlocker !== null}
							onClick={suggestIdea}
						>
							<Lightbulb />
						</TooltipIconButton>
						<TooltipIconButton
							label={blocker ?? "Submit"}
							ariaLabel="Submit"
							unavailable={blocker !== null}
							onClick={handleSubmit}
						>
							<CornerDownLeft />
						</TooltipIconButton>
					</div>
				</div>
			</div>
			{media.isDraggingOver && (
				<div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-card/90 font-body text-body text-accent">
					Drop files to add them to your media
				</div>
			)}
		</div>
	);
}
