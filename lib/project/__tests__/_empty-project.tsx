import type { ReactNode } from "react";
import { ProjectProvider } from "../project-provider";

export const EmptyProject = ({ children }: { children: ReactNode }) => (
	<ProjectProvider
		projectId="project-1"
		initialScript=""
		initialTranscript={[]}
	>
		{children}
	</ProjectProvider>
);
