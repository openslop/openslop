"use client";

import { renderPrompt } from "@/lib/connectors/name-refs";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/components/ui/icon-button";
import {
	AlertCircle,
	AlertCircleFilled,
	CloudUploadFilled,
	History,
	Tag,
	CornerDownLeft,
} from "@/components/ui/icon";
import {
	Popover,
	PopoverContent,
	PopoverHeader,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { useSlateStatic } from "slate-react";
import { applyElementVersion } from "@/lib/canvas/editor-ops";
import type { AssetResult } from "@/lib/connectors/types";
import { getVolumeGain } from "@/lib/canvas/element-playback";
import { formatCost, truncateMiddle } from "@/lib/format";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import type { ElementVersion } from "@/lib/generation/versions";
import { relativeTime } from "@/lib/project/relative-time";
import { cn } from "@/lib/utils";
import {
	useElementHistory,
	useElementHistoryCostUsd,
	useLoadElementHistory,
} from "../hooks/use-element-history";
import { AudioPlayer } from "./audio-player";
import { useGenerateControls } from "./generate-controls-context";
import { HeaderIconButton } from "./header-icon-button";
import { TilePrimaryAction, useViewLarger } from "./tile-actions";
import { MediaWithSkeleton } from "@/lib/components/media-with-skeleton";
import { ThumbnailFace } from "@/components/ui/thumbnail";
import type { MediaViewerProps } from "./media-viewer";

const PROMPT_LENGTH = 72;

const SKELETON_ROWS = [0, 1, 2];

function CostBadge({
	costUsd,
	size,
	children,
}: {
	costUsd: number | undefined;
	size: "xsLabel" | "inlineXs";
	children: ReactNode;
}) {
	if (costUsd === undefined) return null;
	return (
		<Badge variant="subtle" size={size}>
			<Tag />
			{children}
			<span>{formatCost(costUsd)}</span>
		</Badge>
	);
}

function HistoryTotal({ elementId }: { elementId: string }) {
	return (
		<CostBadge costUsd={useElementHistoryCostUsd(elementId)} size="xsLabel">
			Total
		</CostBadge>
	);
}

function VersionThumbnail(viewed: MediaViewerProps) {
	const largeView = useViewLarger(viewed);
	return (
		<ThumbnailFace look="muted" className="group/tile w-16 shrink-0">
			<MediaWithSkeleton outputKind={viewed.kind} src={viewed.src} alt="" />
			<TilePrimaryAction {...largeView.primary} />
			{largeView.dialog}
		</ThumbnailFace>
	);
}

function ElementVersionThumbnail({
	result,
	createdAt,
	name,
}: {
	result: AssetResult;
	createdAt: string;
	name: string;
}) {
	const src = result.videoUrl ?? result.imageUrl;
	if (!src) return null;
	return (
		<VersionThumbnail
			src={src}
			kind={result.videoUrl ? "video" : "image"}
			name={name}
			context="Version history"
			createdAt={createdAt}
			costUsd={result.costUsd}
		/>
	);
}

function ElementVersionRow({
	version,
	label,
	active,
	onRestore,
}: {
	version: ElementVersion;
	label: string;
	active: boolean;
	onRestore: () => void;
}) {
	const result = version.state === "ready" ? version.result : undefined;
	const volume = getVolumeGain(useGenerateControls().element);
	return (
		<li
			aria-current={active}
			className={cn(
				"group flex flex-col gap-1 rounded-md px-2 py-1.5",
				active && "bg-secondary",
			)}
		>
			<div className="flex items-center gap-2.5">
				{result && (
					<ElementVersionThumbnail
						result={result}
						createdAt={version.createdAt}
						name={`version ${label}`}
					/>
				)}
				<div className="flex min-w-0 flex-1 flex-col gap-0.5">
					<span className="flex items-center gap-1.5 text-label-xs text-foreground">
						<span className="font-numeric">v{label}</span>
						<span aria-hidden="true" className="text-muted-foreground">
							·
						</span>
						{version.state === "failed" && (
							<Badge variant="indicator" size="inlineXs">
								<AlertCircleFilled />
								Failed
							</Badge>
						)}
						{result?.uploaded && (
							<Badge variant="subtle" size="inlineXs">
								<CloudUploadFilled />
								Uploaded
							</Badge>
						)}
						<CostBadge costUsd={result?.costUsd} size="inlineXs">
							<span className="sr-only">Cost</span>
						</CostBadge>
						{relativeTime(version.createdAt)}
					</span>
					<span className="w-full truncate text-label-xs text-muted-foreground">
						{version.inputs.prompt
							? truncateMiddle(
									renderPrompt(version.inputs.prompt),
									PROMPT_LENGTH,
								)
							: "No prompt"}
					</span>
				</div>
				{!active && (
					<TooltipIconButton
						label={result ? "Use this version" : "Use this prompt"}
						className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
						onClick={onRestore}
					>
						<CornerDownLeft />
					</TooltipIconButton>
				)}
			</div>
			{version.state === "failed" && (
				<p className="whitespace-pre-wrap wrap-break-word text-label-xs text-muted-foreground">
					{version.error}
				</p>
			)}
			{result?.audioUrl && (
				<div className="flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1">
					<AudioPlayer src={result.audioUrl} volume={volume} />
				</div>
			)}
		</li>
	);
}

function LoadingRows() {
	return (
		<div aria-busy="true" className="flex flex-col">
			<span className="sr-only">Loading history…</span>
			{SKELETON_ROWS.map((row) => (
				<div key={row} className="flex flex-col gap-1.5 px-2 py-2">
					<Skeleton className="h-3 w-28" />
					<Skeleton className="h-3 w-3/4" />
				</div>
			))}
		</div>
	);
}

/**
 * Versions are read on open, and the list that subscribes to them only mounts
 * while the popover is open, so no card watches versions it never shows.
 */
export function ElementHistoryPopover({ elementId }: { elementId: string }) {
	const loadHistory = useLoadElementHistory();
	const [open, setOpen] = useState(false);

	return (
		<Popover
			open={open}
			onOpenChange={(next) => {
				if (next) loadHistory(elementId);
				setOpen(next);
			}}
		>
			<SimpleTooltip label="Generation history">
				<PopoverTrigger asChild>
					<HeaderIconButton ariaLabel="Generation history">
						<History />
					</HeaderIconButton>
				</PopoverTrigger>
			</SimpleTooltip>
			<PopoverContent
				align="start"
				aria-label="Generation history"
				className="w-80 font-medium"
			>
				<PopoverHeader
					title="Generation history"
					action={<HistoryTotal elementId={elementId} />}
				/>
				<div
					aria-live="polite"
					className="-mx-1 flex max-h-80 flex-col overflow-y-auto overscroll-contain"
				>
					<ElementVersionList
						elementId={elementId}
						onClose={() => setOpen(false)}
					/>
				</div>
			</PopoverContent>
		</Popover>
	);
}

function ElementVersionList({
	elementId,
	onClose,
}: {
	elementId: string;
	onClose: () => void;
}) {
	const { versions, status, activeIndex } = useElementHistory(elementId);
	const loadHistory = useLoadElementHistory();
	const queue = useGenerationQueue();
	const editor = useSlateStatic();
	const restore = (version: ElementVersion) => {
		if (version.state === "ready") queue.restoreVersion(version);
		applyElementVersion(editor, elementId, version);
		onClose();
	};

	if (status === "failed")
		return (
			<div className="flex flex-col items-start gap-2 px-2 py-1.5">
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
					onClick={() => loadHistory(elementId)}
				>
					Try again
				</Button>
			</div>
		);

	if (status === "loading") return <LoadingRows />;

	if (versions.length === 0)
		return (
			<p className="px-2 py-1.5 text-label-xs text-muted-foreground">
				No versions yet.
			</p>
		);

	return (
		<ul className="flex flex-col">
			{versions
				.map((version, index) => (
					<ElementVersionRow
						key={version.id}
						version={version}
						label={String(index + 1)}
						active={index === activeIndex}
						onRestore={() => restore(version)}
					/>
				))
				.reverse()}
		</ul>
	);
}
