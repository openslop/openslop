"use client";

import { useSlateStatic } from "slate-react";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { useBuildContext } from "@/lib/generation/use-build-context";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { useProject } from "@/lib/project/use-project";
import { applyTemplate } from "./apply-template";
import { getTemplateById, type Template } from "./templates";

/** The template the project writes against, and the two ways it changes. */
export function useTemplate(): {
	template: Template | undefined;
	applyTemplate: (templateId: string) => void;
	clearTemplate: () => void;
} {
	const editor = useSlateStatic();
	const store = useProjectStoreHandle();
	const queue = useGenerationQueue();
	const buildContext = useBuildContext();
	const templateId = useProject((state) => state.scriptSettings.template);

	return {
		template: getTemplateById(templateId),
		applyTemplate: (id) =>
			applyTemplate(editor, store, queue, buildContext, id),
		clearTemplate: () =>
			store.getState().updateScriptSettings({ template: undefined }),
	};
}
