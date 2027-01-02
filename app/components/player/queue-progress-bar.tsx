"use client";

import { useSlateSelector } from "slate-react";
import { shallow } from "zustand/shallow";
import { Progress } from "@/components/ui/progress";
import { getCanvasElements } from "@/lib/canvas/assets";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { Card } from "@/components/ui/card";
import { DitherLoader } from "@/app/components/canvas/elements/dither-loader";
import { Skeleton } from "@/components/ui/skeleton";

function ProgressContent({
	value,
	label,
}: {
	value: number | null;
	label: string;
}) {
	return (
		<>
			<Progress value={value} aria-label="Generation progress" />
			<div className="text-label text-muted-foreground">{label}</div>
		</>
	);
}

export function QueueProgressBar() {
	const jobs = useQueueSelector((q) => q.getJobCount());
	const elementIds = useSlateSelector(
		({ children }) => getCanvasElements(children).map(({ id }) => id),
		shallow,
	);
	const generated = useQueueSelector(
		(q) => elementIds.filter((id) => q.getResult(id) && !q.getJob(id)).length,
	);
	const total = jobs + generated;
	// `generated` includes results reseeded on reload, so only a job under way means progress.
	const busy = jobs > 0;

	return busy ? (
		<div className="relative flex h-full w-full items-center justify-center">
			<DitherLoader type="video" generating />
			<Card className="w-2/3 max-w-md items-center gap-2">
				<ProgressContent
					value={(generated / total) * 100}
					label={`Generating ${jobs} of ${total} elements`}
				/>
			</Card>
		</div>
	) : (
		<Skeleton className="flex h-full w-full items-center justify-center">
			<div className="flex w-2/3 max-w-md flex-col items-center gap-2">
				<ProgressContent value={null} label="Preparing…" />
			</div>
		</Skeleton>
	);
}
