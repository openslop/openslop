"use client";

import { useCallback } from "react";
import { useSlateStatic } from "slate-react";
import { resolveModel } from "@/lib/connectors/models";
import { useProjectId } from "@/lib/project/project-provider";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import type { CaptionsRequest } from "./captions-job";

/** Reads the project's captions request at the moment a job is queued. */
export function useCaptionsRequest(): () => CaptionsRequest {
	const editor = useSlateStatic();
	const store = useProjectStoreHandle();
	const projectId = useProjectId();
	return useCallback(
		() => ({
			model: resolveModel("captions", editor.defaultModels().captions),
			projectId,
			language: store.getState().scriptSettings.language,
		}),
		[editor, store, projectId],
	);
}
