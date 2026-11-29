import { useSlateSelector } from "slate-react";
import { sceneNumberOf } from "@/lib/canvas/scenes";

export function useSceneNumber(sceneId: string): number {
	return useSlateSelector((editor) => sceneNumberOf(editor.children, sceneId));
}
