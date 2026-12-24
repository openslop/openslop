"use client";

import type { ReactNode } from "react";
import { Slate } from "slate-react";
import { composeProviders } from "@/lib/components/compose-providers";
import { LiveGraphProvider } from "@/lib/generation/live-graph-provider";
import { useRequeueStaleResults } from "@/lib/generation/use-auto-generate";
import { CanvasHistoryProvider } from "@/lib/project/canvas-history-provider";
import { RenderLayoutProvider } from "../player/render-layout-context";
import { BottomViewProvider } from "../player/bottom-view-context";
import { PlayerPlacementProvider } from "../player/player-placement-context";
import { PlayerControlProvider } from "../player/player-control-context";
import { ActiveSceneProvider } from "../scene-selection/active-scene-context";
import { PlayingElementsProvider } from "../scene-selection/playing-elements-context";
import { AutoScrollProvider } from "../scene-selection/auto-scroll-context";
import { WorkspaceProvider } from "./workspace-context";
import { ActiveCaptionFont } from "./caption-fonts";
import { SloppyProvider } from "../sloppy/sloppy-provider";
import { SloppyUnread } from "../sloppy/sloppy-unread";
import { AgentBridge } from "../sloppy/agent-bridge";
import { EditorPanelProvider } from "./panel/editor-panel-context";
import { MediaPanelProvider } from "./media/media-panel-context";
import { AssetEditProvider } from "./elements/named-asset/asset-edit-provider";
import { useEditorSession } from "./hooks/use-editor-session";
import { useProjectHistoryHotkeys } from "./project-history-keymap";

const CanvasScopedProviders = composeProviders(
	WorkspaceProvider,
	LiveGraphProvider,
	RenderLayoutProvider,
	PlayerPlacementProvider,
	BottomViewProvider,
	PlayerControlProvider,
	ActiveSceneProvider,
	PlayingElementsProvider,
	AutoScrollProvider,
	SloppyProvider,
	EditorPanelProvider,
	MediaPanelProvider,
	AssetEditProvider,
);

function RequeueStaleResults() {
	useRequeueStaleResults();
	return null;
}

/** The document lives in `<Slate>`: consumers subscribe to the slices they need and reach the editor with `useSlateStatic()`. */
export function CanvasProviders({ children }: { children: ReactNode }) {
	const { editor, onDocumentChange, history } = useEditorSession();
	useProjectHistoryHotkeys(editor);

	return (
		<Slate
			editor={editor}
			initialValue={editor.children}
			onValueChange={onDocumentChange}
		>
			<CanvasHistoryProvider history={history}>
				<CanvasScopedProviders>
					<ActiveCaptionFont />
					<SloppyUnread />
					<AgentBridge />
					<RequeueStaleResults />
					{children}
				</CanvasScopedProviders>
			</CanvasHistoryProvider>
		</Slate>
	);
}
