"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Download } from "@/components/ui/icon";
import { CloseButton } from "@/components/ui/close-button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { ToastCard } from "@/components/ui/toast-card";
import { formatBytes } from "@/lib/format";

export function ExportProgressToast({
	progress,
	onView,
}: {
	progress: number;
	onView: () => void;
}) {
	return (
		<ToastCard className="w-[320px]">
			<Spinner className="text-muted-foreground" />
			<div className="flex min-w-0 flex-1 flex-col gap-1.5">
				<span className="text-label font-medium">Exporting video…</span>
				<Progress value={progress * 100} aria-label="Export progress" />
			</div>
			<Button
				type="button"
				variant="link"
				size="xs"
				onClick={onView}
				className="shrink-0"
			>
				View
			</Button>
		</ToastCard>
	);
}

export function ExportDoneToast({
	url,
	size,
	toastId,
	onView,
}: {
	url: string;
	size: number;
	toastId: string | number;
	onView: () => void;
}) {
	return (
		<ToastCard className="w-[320px]">
			<div className="flex min-w-0 flex-1 flex-col">
				<button
					type="button"
					onClick={onView}
					className="rounded-sm text-left text-label font-medium hover:underline focus-ring"
				>
					Export ready
				</button>
				<span className="text-label text-muted-foreground">
					{formatBytes(size)}
				</span>
			</div>
			<Button asChild variant="generate" size="sm">
				<a href={url} download onClick={() => toast.dismiss(toastId)}>
					<Download size={14} />
					Download
				</a>
			</Button>
			<CloseButton onClick={() => toast.dismiss(toastId)} />
		</ToastCard>
	);
}
