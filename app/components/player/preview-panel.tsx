"use client";

import { DitherLoader } from "@/app/components/canvas/elements/dither-loader";
import { useSloppy } from "../sloppy/sloppy-provider";
import { useLayout } from "./render-layout-context";
import { ProjectPreview } from "./project-preview";
import { QueueProgressBar } from "./queue-progress-bar";
import { PlayerShimmer } from "./player-shimmer";

function PreviewPanelBody() {
	const { layout, ready } = useLayout();
	const { writingScript } = useSloppy();

	if (writingScript) {
		return (
			<PlayerShimmer>
				<div className="text-label text-muted-foreground">Writing script…</div>
			</PlayerShimmer>
		);
	}
	if (!ready) return <QueueProgressBar />;
	if (!layout.series.length)
		return <DitherLoader type="video" generating={false} />;
	return <ProjectPreview layout={layout} />;
}

export function PreviewPanel() {
	return (
		<div className="relative h-full w-full overflow-hidden bg-card">
			<div className="relative z-2 h-full w-full">
				<PreviewPanelBody />
			</div>
		</div>
	);
}
