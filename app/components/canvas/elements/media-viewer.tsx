"use client";

import type { ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { CloseButton } from "@/components/ui/close-button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { Link, Tag } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { Separator } from "@/components/ui/separator";
import type { VisualKind } from "@/lib/canvas/types";
import { MediaWithSkeleton } from "@/lib/components/media-with-skeleton";
import { formatCost, formatDateTime } from "@/lib/format";
import { toastError } from "@/lib/toast-error";

export type MediaViewerProps = {
	src: string;
	kind: VisualKind;
	name: string;
	/** Where the media sits in the project, e.g. "Character". */
	context?: string;
	/** When the media was made, for media that records it. */
	createdAt?: string;
	/** What generating it cost, for media that records it. */
	costUsd?: number;
	/** Replaces the details line, for details read only while the viewer is open. */
	details?: ReactNode;
};

type ViewerDetails = Pick<
	MediaViewerProps,
	"context" | "createdAt" | "costUsd"
>;

/** Where the media sits, when it was made and what it cost. */
export function MediaViewerDetails({
	context,
	createdAt,
	costUsd,
}: ViewerDetails) {
	const details = [context, createdAt && `Created ${formatDateTime(createdAt)}`]
		.filter(Boolean)
		.join(" · ");
	return (
		<DialogDescription className="flex items-center gap-1.5 text-label-xs">
			{details && <span className="truncate">{details}</span>}
			{costUsd !== undefined && (
				<Badge variant="muted" size="inlineXs">
					<Tag />
					<span className="sr-only">Cost</span>
					<span>{formatCost(costUsd)}</span>
				</Badge>
			)}
		</DialogDescription>
	);
}

function ViewerActions({ src }: Pick<MediaViewerProps, "src">) {
	const copyLink = () =>
		navigator.clipboard.writeText(src).then(
			() => toast("Copied the link"),
			(error: unknown) => toastError(error, "Couldn't copy the link"),
		);
	return (
		<div className="flex shrink-0 items-center gap-1">
			<TooltipIconButton label="Copy link" onClick={copyLink}>
				<Link />
			</TooltipIconButton>
			<DialogClose asChild>
				<CloseButton />
			</DialogClose>
		</div>
	);
}

/** The media large, while `open`. */
export function MediaViewerDialog({
	src,
	kind,
	name,
	context,
	createdAt,
	costUsd,
	details = (
		<MediaViewerDetails
			context={context}
			createdAt={createdAt}
			costUsd={costUsd}
		/>
	),
	open,
	onOpenChange,
}: MediaViewerProps & {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				surface="elevated"
				// The first button is a tooltip trigger, which would take the first Escape.
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					if (event.currentTarget instanceof HTMLElement)
						event.currentTarget.focus();
				}}
				showCloseButton={false}
				className="max-w-7xl gap-2"
			>
				<div className="flex items-center justify-between gap-3">
					<div className="flex min-w-0 flex-col gap-0.5">
						<DialogTitle className="truncate text-label">{name}</DialogTitle>
						{details}
					</div>
					<ViewerActions src={src} />
				</div>
				<Separator bleed />
				<div className="relative h-[80dvh] overflow-hidden rounded-md">
					<MediaWithSkeleton
						outputKind={kind}
						src={src}
						alt={name}
						objectFit="contain"
						videoControls="native"
					/>
				</div>
			</DialogContent>
		</Dialog>
	);
}
