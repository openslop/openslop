"use client";

import { Card } from "@/components/ui/card";
import { DitherLoader } from "@/app/components/canvas/elements/dither-loader";
import { useSloppy } from "../sloppy/sloppy-provider";
import { useLayout } from "./render-layout-context";
import { ProjectPreview } from "./project-preview";
import { QueueProgressBar } from "./queue-progress-bar";

function PreviewPanelBody() {
	const { layout, ready } = useLayout();
	const { writingScript } = useSloppy();

	if (writingScript) {
		return (
			<div className="relative flex h-full w-full items-center justify-center">
				<DitherLoader type="video" generating />
				<Card className="text-label text-muted-foreground">
					Writing script…
				</Card>
			</div>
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
