import { useMemo } from "react";
import type { Editor } from "slate";
import { useSlateSelector, useSlateStatic } from "slate-react";
import type { Scene } from "@/lib/canvas/types";
import { isScene } from "@/lib/canvas/scenes";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { getLayoutKey } from "@/lib/render/layout-key";
import { resolveElements } from "@/lib/render/resolve";
import { buildRenderLayout } from "@/lib/render/scene-builder";
import { useProject } from "@/lib/project/use-project";
import type { RenderLayout } from "@/lib/render/types";

// Selecting the key rather than the document keeps every layout consumer off
// the per-keystroke render path: they update when the rendered video would.
const selectLayoutKey = ({ children }: Editor) => getLayoutKey(children);

export function useRenderLayout(): {
	layout: RenderLayout;
	scenes: Scene[];
} {
	const editor = useSlateStatic();
	const queue = useGenerationQueue();
	const resultRevision = useQueueSelector((q) => q.getResultRevision());
	const videoSettings = useProject((state) => state.videoSettings);
	const layoutKey = useSlateSelector(selectLayoutKey);

	return useMemo(() => {
		const scenes = editor.children.filter(isScene);
		const resolved = resolveElements(scenes, queue.getResult);
		return { layout: buildRenderLayout(resolved, videoSettings), scenes };
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [editor, layoutKey, resultRevision, videoSettings, queue]);
}
