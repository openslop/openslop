"use client";

import { memo } from "react";
import { Lock, X } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { TooltipIconButton } from "@/components/ui/icon-button";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { useProject } from "@/lib/project/use-project";
import { LeaveLink } from "./leave-link";
import { GenerateStatusIcon } from "./canvas/elements/generate-status-icon";
import { useGenerateAll } from "./canvas/hooks/use-generate-all";
import {
	countPhrase,
	type GenerateStatus,
} from "./canvas/hooks/use-generate-scope";
import { useSloppy } from "./sloppy/sloppy-provider";
import { WAIT_FOR_SLOPPY } from "./sloppy/turn-display";
import { ExportButton } from "./player/export-button";
import { ToolbarProjectCost } from "./project-cost-badge";
import UserProfile from "./user-profile";
import editorStyles from "./editor.module.css";

function Breadcrumbs() {
	const title = useProject((state) => state.title);

	return (
		<nav aria-label="Breadcrumb" className="col-start-2 w-full overflow-hidden">
			<ol className="flex min-w-0 items-center gap-1.5 text-label font-book text-foreground">
				<li className="shrink-0">
					<Button variant="ghost" size="xs" asChild className="font-book">
						<LeaveLink href="/">
							<Lock />
							<span className="max-sm:sr-only">Personal</span>
						</LeaveLink>
					</Button>
				</li>
				{title && (
					<>
						<li aria-hidden="true" className="shrink-0">
							/
						</li>
						<li className="min-w-0">
							<span aria-current="page" className="block truncate px-2">
								{title}
							</span>
						</li>
					</>
				)}
			</ol>
		</nav>
	);
}

function generateLabel(status: GenerateStatus): string {
	if (status.state === "empty") return "Generate all";
	if (status.state === "busy") return "Generating…";
	if (status.state === "done") return "All generated";
	return countPhrase(status);
}

function EditorToolbarComponent() {
	const { loading, writingScript, stop } = useSloppy();
	const { status, run, description } = useGenerateAll();
	const queue = useGenerationQueue();
	const generating = useQueueSelector((q) => q.isBusy());
	// The queue also runs assets, drafts and captions, which `status` leaves out.
	const shown: GenerateStatus =
		loading || generating ? { state: "busy" } : status;
	const label = loading ? "Writing…" : generateLabel(shown);

	const cancelActions = [
		...(writingScript
			? [{ label: "Cancel writing script", onClick: stop }]
			: []),
		...(generating
			? [{ label: "Cancel generation", onClick: () => queue.cancelAll() }]
			: []),
	];

	return (
		<div
			className={`relative z-40 grid w-full shrink-0 grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center justify-items-start gap-3 py-1.5 pr-4 pl-0 ${editorStyles.toolbarEnter}`}
		>
			<div className="flex w-14 shrink-0 justify-center pl-1 lg:w-[72px]">
				<UserProfile />
			</div>
			<Breadcrumbs />
			<div className="flex items-center justify-end gap-2 justify-self-end">
				<ToolbarProjectCost />
				{cancelActions.map(({ label, onClick }) => (
					<TooltipIconButton
						key={label}
						label={label}
						variant="quiet"
						size="sm"
						chip
						className="self-center"
						onClick={onClick}
					>
						<X />
					</TooltipIconButton>
				))}
				<Button
					type="button"
					variant="generate"
					size="sm"
					className="shrink-0"
					aria-label={label}
					tooltip={loading ? WAIT_FOR_SLOPPY : description}
					tooltipSide="bottom"
					unavailable={shown.state !== "pending"}
					onClick={run}
				>
					<GenerateStatusIcon state={shown.state} />
					<span className="hidden sm:inline">{label}</span>
				</Button>
				<ExportButton />
			</div>
		</div>
	);
}

export const EditorToolbar = memo(EditorToolbarComponent);
