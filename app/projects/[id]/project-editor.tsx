"use client";

import { useState, type ReactNode } from "react";
import type { SloppyMessage } from "@/lib/agent/types";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createProjectStore } from "@/lib/project/store";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import type { SavedProject } from "@/lib/project/saved-project";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { useAccount } from "@/lib/user/use-account";
import { elementHistoryStorage } from "@/lib/project/element-history";
import { CanvasProviders } from "@/app/components/canvas/canvas-providers";
import PrePromptView from "@/app/components/pre-prompt-view";
import UserProfile from "@/app/components/user-profile";
import PostPromptView from "@/app/components/post-prompt-view";
import { useShowWorkspace } from "@/app/components/canvas/workspace-context";

function Editor() {
	const showWorkspace = useShowWorkspace();

	return (
		<div className="flex min-h-screen flex-col items-center">
			{!showWorkspace && (
				<div className="flex w-full shrink-0 items-center px-5 py-4">
					<UserProfile />
				</div>
			)}
			<div
				className={`flex w-full flex-1 flex-col items-center transition-[padding] duration-700 ease-out motion-reduce:transition-none ${
					showWorkspace ? "" : "pt-[22vh]"
				}`}
			>
				{showWorkspace ? <PostPromptView /> : <PrePromptView />}
			</div>
		</div>
	);
}

export default function ProjectEditor({
	projectId,
	initial,
	initialTranscript,
}: {
	projectId: string;
	initial: SavedProject;
	initialTranscript: SloppyMessage[];
}): ReactNode {
	const [store] = useState(() => createProjectStore(initial.store));
	const limits = useAccount((state) => state.concurrencyLimits);

	return (
		<TooltipProvider>
			<GenerationQueueProvider
				initialState={initial.generation}
				storage={elementHistoryStorage(projectId)}
				limits={limits}
			>
				<ProjectStoreProvider store={store}>
					<ProjectProvider
						projectId={projectId}
						initialScript={initial.script}
						initialTranscript={initialTranscript}
					>
						<CanvasProviders>
							<Editor />
						</CanvasProviders>
					</ProjectProvider>
				</ProjectStoreProvider>
			</GenerationQueueProvider>
		</TooltipProvider>
	);
}
