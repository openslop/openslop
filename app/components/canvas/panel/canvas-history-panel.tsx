"use client";

import { useEffect } from "react";
import { useSloppy } from "@/app/components/sloppy/sloppy-provider";
import { WAIT_FOR_SLOPPY } from "@/app/components/sloppy/turn-display";
import { UserAvatar } from "@/app/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, Eye, RotateCcw } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import {
	useCanvasHistory,
	useCanvasHistoryState,
} from "@/lib/project/canvas-history-provider";
import type { CanvasVersion } from "@/lib/project/canvas-history";
import { relativeTime } from "@/lib/project/relative-time";
import { toastError } from "@/lib/toast-error";
import { useAccount } from "@/lib/user/use-account";
import { cn } from "@/lib/utils";
import { REVEAL_ON_HOVER } from "../elements/reveal-on-hover";

const SKELETON_ROWS = [0, 1, 2];

function viewBlocker(sloppyBusy: boolean, generating: boolean) {
	if (sloppyBusy) return WAIT_FOR_SLOPPY;
	if (generating) return "Wait for generation to finish";
	return null;
}

function CanvasVersionRow({
	version,
	previewing,
	isCurrent,
	onView,
	onRestore,
}: {
	version: CanvasVersion;
	previewing: boolean;
	isCurrent: boolean;
	onView: () => void;
	onRestore: () => void;
}) {
	const user = useAccount((state) => state.user);
	const generating = useQueueSelector((q) => q.isBusy());
	const { loading } = useSloppy();
	const blocker = viewBlocker(loading, generating);

	return (
		<li
			aria-current={previewing ? "true" : undefined}
			className={cn(
				"group/version grain relative shrink-0 overflow-hidden rounded-xl bg-element-card shadow-elevation-1",
				previewing && "ring-2 ring-accent",
			)}
		>
			<div className="relative z-10 flex items-center gap-2.5 p-3 text-panel-fg">
				<UserAvatar user={user} size="sm" />
				<div className="flex min-w-0 flex-1 flex-col gap-0.5">
					<time dateTime={version.updatedAt} className="truncate text-label-xs">
						{formatDateTime(version.updatedAt)}
					</time>
					<span className="flex min-w-0 items-center gap-1.5 text-label-xs text-muted-foreground">
						<span className="truncate">{relativeTime(version.updatedAt)}</span>
						{isCurrent && (
							<Badge variant="muted" size="inlineXs">
								Current
							</Badge>
						)}
					</span>
				</div>
				{previewing ? (
					<Button
						type="button"
						variant="secondary"
						size="sm"
						onClick={onRestore}
					>
						<RotateCcw />
						Restore
					</Button>
				) : (
					<Button
						type="button"
						variant="secondary"
						size="sm"
						tooltip={blocker ?? "Show this version on the canvas"}
						unavailable={blocker !== null}
						onClick={onView}
						className={REVEAL_ON_HOVER.version}
					>
						<Eye />
						View
					</Button>
				)}
			</div>
		</li>
	);
}

function LoadingRows() {
	return (
		<div aria-busy="true" className="flex flex-col gap-3">
			<span className="sr-only">Loading history…</span>
			{SKELETON_ROWS.map((row) => (
				<Skeleton key={row} className="h-14 rounded-xl" />
			))}
		</div>
	);
}

export function CanvasHistoryPanel() {
	const history = useCanvasHistory();
	const { versions, status, previewId } = useCanvasHistoryState();

	useEffect(() => {
		void history.load();
	}, [history]);

	if (status === "failed")
		return (
			<div className="flex flex-col items-start gap-2">
				<p
					role="alert"
					className="flex items-center gap-1.5 text-label-xs text-destructive"
				>
					<AlertCircle size={14} />
					Could not load history.
				</p>
				<Button
					type="button"
					variant="secondary"
					size="sm"
					onClick={() => void history.load()}
				>
					Try again
				</Button>
			</div>
		);

	if (status === "loading") return <LoadingRows />;

	if (versions.length === 0)
		return (
			<p className="text-label-xs text-muted-foreground">
				No versions yet. Your edits are saved here as you work.
			</p>
		);

	return (
		<ul className="flex flex-col gap-3">
			{versions.map((version, index) => (
				<CanvasVersionRow
					key={version.id}
					version={version}
					previewing={version.id === previewId}
					isCurrent={index === 0 && previewId === null}
					onView={() =>
						history.preview(version.id).catch((error: unknown) => {
							toastError(error, "Opening this version failed");
						})
					}
					onRestore={history.restore}
				/>
			))}
		</ul>
	);
}
