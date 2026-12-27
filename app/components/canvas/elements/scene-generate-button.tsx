"use client";

import { useCallback } from "react";
import type { Scene } from "@/lib/canvas/types";
import { useGenerateScope } from "../hooks/use-generate-scope";
import { ElementActionButton } from "./element-action-button";
import { GenerateStatusIcon } from "./generate-status-icon";

export function SceneGenerateButton({ scene }: { scene: Scene }) {
	const select = useCallback(() => scene.children, [scene.children]);
	const { status, run, description } = useGenerateScope(select, "scene");

	return (
		<ElementActionButton
			icon={<GenerateStatusIcon state={status.state} />}
			label={description}
			look="icon"
			variant="generate"
			unavailable={status.state !== "pending"}
			onClick={run}
		/>
	);
}
