"use client";

import { Progress } from "@/components/ui/progress";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { PlayerShimmer } from "./player-shimmer";

export function QueueProgressBar() {
	const jobs = useQueueSelector((q) => q.getJobCount());
	const generated = useQueueSelector((q) => q.getGeneratedCount());
	const total = jobs + generated;
	// `generated` includes results reseeded on reload, so only a job under way means progress.
	const busy = jobs > 0;

	return (
		<PlayerShimmer>
			<div className="flex w-2/3 max-w-md flex-col items-center gap-2">
				<Progress
					value={busy ? (generated / total) * 100 : null}
					aria-label="Generation progress"
				/>
				<div className="text-label text-muted-foreground">
					{busy ? `Generating ${jobs} of ${total} elements` : "Preparing…"}
				</div>
			</div>
		</PlayerShimmer>
	);
}
