"use client";

import { useSlateSelector, useSlateStatic } from "slate-react";
import { clearDraft, isBlankDraft } from "@/lib/canvas/asset-ops";
import { requireAsset } from "@/lib/canvas/assets";
import {
	MEDIA_CONTENT_TYPES,
	mediaDraftTypeOf,
	type AssetElement,
	type MediaContentType,
	type MediaDraftType,
} from "@/lib/canvas/types";
import { buildNode } from "@/lib/generation/generation-graph";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { useBuildContext } from "@/lib/generation/use-build-context";
import { Badge } from "@/components/ui/badge";
import { MediaToggle } from "@/components/ui/media-toggle";
import { ModelAttribute } from "../elements/attributes/model-attribute";
import { ELEMENT_CONFIGS } from "../elements/element-configs";
import {
	GenerateControlsProvider,
	useGenerateControls,
} from "../elements/generate-controls-context";
import { GenerateButton } from "../elements/generate-button";
import { ResetButton } from "../elements/reset-edits-button";
import { PanelCard, PanelField } from "../panel/panel-card";
import { DraftPictures, DraftSettings } from "./draft-attributes";
import { generateDraft, runningJobIds } from "./draft-job";
import { DraftPrompt } from "./draft-prompt";

const TYPE_OPTIONS = MEDIA_CONTENT_TYPES.map((type) => ({
	value: type,
	label: ELEMENT_CONFIGS[type].label,
	text: ELEMENT_CONFIGS[type].label,
	icon: ELEMENT_CONFIGS[type].Icon,
}));

function ClearDraftButton({ draft }: { draft: AssetElement }) {
	const editor = useSlateStatic();
	if (isBlankDraft(editor, draft)) return null;
	return (
		<ResetButton
			tooltip="Clear the prompt and settings"
			onClick={() => clearDraft(editor, draft)}
			className="w-full"
		/>
	);
}

/** Each job makes a new version in the media, so a draft can always start another. */
function DraftGenerateButton({
	draft,
}: {
	draft: AssetElement<MediaDraftType>;
}) {
	const { hasPrompt } = useGenerateControls();
	const queue = useGenerationQueue();
	const buildContext = useBuildContext();
	return (
		<GenerateButton
			job={null}
			hasPrompt={hasPrompt}
			hasResult={false}
			queuedReason={null}
			onGenerate={() => generateDraft(queue, buildNode(draft, buildContext()))}
			className="w-full"
		/>
	);
}

function DraftJobCount({ draftId }: { draftId: string }) {
	const count = useQueueSelector((q) => runningJobIds(q, draftId).length);
	return (
		<span role="status" className="flex">
			{count > 0 && (
				<Badge variant="muted" size="sm">
					Generating <span className="font-numeric">{count}</span>
				</Badge>
			)}
		</span>
	);
}

/** One draft per type: switching type keeps each one's prompt and settings. */
export function DraftCard({
	type,
	onTypeChange,
}: {
	type: MediaContentType;
	onTypeChange: (type: MediaContentType) => void;
}) {
	const draft = useSlateSelector((editor) =>
		requireAsset(editor.children, mediaDraftTypeOf(type)),
	);
	return (
		<PanelCard title="Generate" action={<DraftJobCount draftId={draft.id} />}>
			<MediaToggle
				ariaLabel="Type"
				value={type}
				onChange={onTypeChange}
				options={TYPE_OPTIONS}
			/>
			<PanelField label="Model">
				<ModelAttribute element={draft} label="Model" look="panel" />
			</PanelField>
			<GenerateControlsProvider element={draft}>
				<DraftPictures element={draft} />
				<DraftPrompt draft={draft} />
				<DraftSettings element={draft} />
				<DraftGenerateButton draft={draft} />
				<ClearDraftButton draft={draft} />
			</GenerateControlsProvider>
		</PanelCard>
	);
}
