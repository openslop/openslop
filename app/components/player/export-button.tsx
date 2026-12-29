"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "@/components/ui/icon";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
	PopoverHeader,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SelectField } from "@/components/ui/select-field";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { formatBytes } from "@/lib/format";
import { RESOLUTIONS, type Resolution } from "@/lib/render/resolutions";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { useSloppy } from "../sloppy/sloppy-provider";
import { WAIT_FOR_SLOPPY } from "../sloppy/turn-display";
import { useLayout } from "./render-layout-context";
import { useExport } from "./use-export";

const RESOLUTION_OPTIONS = RESOLUTIONS.map((resolution) => ({
	value: resolution,
	label: resolution,
}));

export function exportBlocker({
	sloppyBusy,
	hasContent,
	generating,
}: {
	sloppyBusy: boolean;
	hasContent: boolean;
	generating: boolean;
}): string | null {
	if (sloppyBusy) return WAIT_FOR_SLOPPY;
	if (!hasContent) return "Generate at least one visual or voice element first";
	if (generating) return "Wait for generation to finish";
	return null;
}

export function ExportButton() {
	const { layout } = useLayout();
	const generating = useQueueSelector((q) => q.isBusy());
	const { loading } = useSloppy();
	const { state, exportVideo, reset, open, setOpen } = useExport();
	const [resolution, setResolution] = useState<Resolution>("1080p");

	const blocker = exportBlocker({
		sloppyBusy: loading,
		hasContent: layout.series.length > 0,
		generating,
	});
	const isRendering = state.type === "progress";

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					type="button"
					variant="secondary"
					size="sm"
					className="shrink-0"
					aria-label="Export"
					unavailable={blocker !== null}
					tooltip={blocker ?? "Export this video"}
				>
					<Download />
					<span className="hidden sm:inline">Export</span>
				</Button>
			</PopoverTrigger>
			{/* Dock the popover to the viewport's bottom-right, independent of the toolbar trigger. */}
			<PopoverAnchor className="pointer-events-none fixed right-4 bottom-4" />
			<PopoverContent
				aria-label="Export"
				align="end"
				side="top"
				sideOffset={8}
				className="w-80 font-medium"
			>
				<PopoverHeader title="Export" />

				{(state.type === "starting" || state.type === "progress") && (
					<div className="animate-fadeInUp flex flex-col gap-2">
						<div className="flex items-center justify-between text-label font-medium">
							<span className="flex items-center gap-2">
								<Spinner size={14} className="text-muted-foreground" />
								{isRendering ? "Rendering…" : "Starting…"}
							</span>
							{isRendering && (
								<span className="font-numeric">
									{Math.round(state.progress * 100)}%
								</span>
							)}
						</div>
						<Progress
							value={isRendering ? state.progress * 100 : 0}
							aria-label="Export progress"
							className="h-2.5"
						/>
					</div>
				)}

				{state.type === "done" && (
					<div className="flex animate-in flex-col gap-3 fade-in">
						<div className="flex items-center justify-between text-label">
							<span>Size</span>
							<span className="font-numeric">{formatBytes(state.size)}</span>
						</div>
						<Button asChild variant="generate" size="sm" className="w-full">
							<a href={state.url} download>
								<Download />
								Download
							</a>
						</Button>
						<Button
							type="button"
							variant="panel"
							size="sm"
							onClick={reset}
							className="w-full"
						>
							Export again
						</Button>
					</div>
				)}

				{(state.type === "idle" || state.type === "error") && (
					<>
						<div className="flex items-center justify-between gap-3">
							<span className="text-label">Resolution</span>
							<SelectField
								value={resolution}
								options={RESOLUTION_OPTIONS}
								onChange={setResolution}
								ariaLabel="Resolution"
							/>
						</div>
						{state.type === "error" && (
							<p role="alert" className="mt-3 text-label text-destructive">
								{state.message}
							</p>
						)}
						<Separator bleed />
						<Button
							type="button"
							variant="generate"
							size="sm"
							onClick={() => exportVideo(layout, resolution)}
							disabled={blocker !== null}
							className="w-full"
						>
							<Download />
							Export
						</Button>
					</>
				)}
			</PopoverContent>
		</Popover>
	);
}
