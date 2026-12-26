"use client";

import type { ComponentProps } from "react";
import { History } from "@/components/ui/icon";
import { SimpleTooltip } from "@/components/ui/tooltip";
import {
	useCanvasHistory,
	useCanvasHistoryState,
} from "@/lib/project/canvas-history-provider";
import { relativeTime } from "@/lib/project/relative-time";
import { useCanvasVersionBlocker } from "./hooks/use-canvas-version-blocker";

function BannerAction(props: Omit<ComponentProps<"button">, "className">) {
	return (
		<button
			type="button"
			className="focus-ring rounded-md underline decoration-1 underline-offset-2 hover:decoration-2 aria-disabled:cursor-default unavailable:opacity-50"
			{...props}
		/>
	);
}

function ReturnToLatest({ onReturn }: { onReturn: () => void }) {
	const blocker = useCanvasVersionBlocker();
	return (
		<SimpleTooltip label={blocker ?? "Discard the edits you made here"}>
			<BannerAction
				aria-disabled={blocker !== null || undefined}
				onClick={blocker ? undefined : onReturn}
			>
				return to latest
			</BannerAction>
		</SimpleTooltip>
	);
}

/** The live region stays mounted so the warning is announced when it appears. */
export function CanvasVersionBanner() {
	const history = useCanvasHistory();
	const { versions, previewId } = useCanvasHistoryState();
	const version = versions.find((entry) => entry.id === previewId);

	return (
		<div role="status">
			{previewId && (
				<div className="mx-2 mt-3 mb-2 flex items-center justify-center gap-2 rounded-md bg-caution-soft px-3 py-1.5 text-center text-caution-soft-foreground">
					<History />
					<p className="text-label leading-5 font-medium">
						{version
							? `Viewing the version from ${relativeTime(version.updatedAt)}.`
							: "Viewing a saved version."}{" "}
						<BannerAction onClick={history.restore}>
							Restore this version
						</BannerAction>{" "}
						to keep it and the edits you made here, or{" "}
						<ReturnToLatest onReturn={history.backToLatest} /> without them.
					</p>
				</div>
			)}
		</div>
	);
}
