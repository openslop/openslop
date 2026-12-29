import { Editor } from "slate";
import { requireAsset } from "@/lib/canvas/assets";
import {
	removeProjectAssets,
	setAsset,
	setReferenceImages,
} from "@/lib/canvas/asset-ops";
import { buildNode } from "@/lib/generation/generation-graph";
import type { BuildContext } from "@/lib/generation/graph";
import type { GenerationQueue } from "@/lib/generation/queue";
import type { ProjectStore } from "@/lib/project/store";
import { DEFAULT_VIDEO_FORMAT } from "@/lib/project/video-format";
import { getTemplate } from "./templates";

export function applyTemplate(
	editor: Editor,
	store: ProjectStore,
	queue: GenerationQueue,
	buildContext: () => BuildContext,
	templateId: string,
) {
	const template = getTemplate(templateId);
	const { setTitle, updateScriptSettings } = store.getState();
	setTitle("");
	updateScriptSettings({
		template: template.id,
		length: template.length,
		format: DEFAULT_VIDEO_FORMAT,
	});

	const characters = Object.entries(template.characters);
	Editor.withoutNormalizing(editor, () => {
		removeProjectAssets(editor);

		setAsset(editor, "asset_style", undefined, {
			text: template.style.description,
		});
		setReferenceImages(editor, template.referenceImages);
		for (const [name, { appearance, avatar: _, ...voice }] of characters) {
			if (appearance)
				setAsset(editor, "asset_avatar", name, { text: appearance });
			setAsset(editor, "asset_voice", name, { attrs: voice });
		}
	});

	const context = buildContext();
	for (const [name, { avatar }] of characters) {
		if (!avatar) continue;
		queue.commitResult(
			buildNode(requireAsset(editor.children, "asset_avatar", name), context),
			{ imageUrl: avatar, durationSec: 0 },
			{ pinned: true },
		);
	}
}
