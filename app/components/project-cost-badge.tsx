"use client";

import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Tag } from "@/components/ui/icon";
import { CONNECTOR_PRESENTATION } from "@/lib/connectors/presentation";
import { formatCost, formatDateTime } from "@/lib/format";
import { useProjectId } from "@/lib/project/project-provider";
import {
	useProjectCostedJobs,
	useProjectCostUsd,
} from "@/lib/project/project-cost";
import { modelLabel } from "./models/model-select";
import { UsdAmount } from "./usd-amount";

export function ProjectCostBadge({
	children,
	...props
}: ComponentProps<typeof Badge>) {
	return (
		<Badge variant="subtle" {...props}>
			<Tag />
			{children}
			<UsdAmount usd={useProjectCostUsd(useProjectId())} />
		</Badge>
	);
}

function ProjectCostBreakdown() {
	const jobs = useProjectCostedJobs(useProjectId());
	if (jobs === undefined)
		return (
			<p role="status" className="text-label text-muted-foreground">
				Loading project costs…
			</p>
		);
	if (jobs.length === 0)
		return (
			<p role="status" className="text-label text-muted-foreground">
				No project costs yet.
			</p>
		);
	return (
		<div
			className="overflow-x-auto focus-ring"
			role="region"
			aria-label="Project cost breakdown"
			tabIndex={0}
		>
			<table className="w-full border-collapse text-left text-label">
				<thead className="text-muted-foreground">
					<tr>
						{["Date", "Type", "Model", "Status", "Cost"].map((label) => (
							<th
								key={label}
								scope="col"
								className="p-2 font-medium last:text-right"
							>
								{label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{jobs.map((job) => (
						<tr key={job.id} className="border-t border-border">
							<td className="p-2 whitespace-nowrap">
								<time dateTime={job.created_at}>
									{formatDateTime(job.created_at)}
								</time>
							</td>
							<td className="p-2">
								{CONNECTOR_PRESENTATION[job.connector_type].label}
							</td>
							<td className="p-2 wrap-break-word">{modelLabel(job.request)}</td>
							<td className="p-2">
								<Badge variant="muted" className="capitalize">
									{job.status}
								</Badge>
							</td>
							<td className="p-2 text-right font-numeric whitespace-nowrap">
								{formatCost(job.cost_usd)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

export function ToolbarProjectCost() {
	const usd = useProjectCostUsd(useProjectId());
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button
					type="button"
					variant="secondary"
					size="readout"
					tooltip="View project cost breakdown"
					tooltipSide="bottom"
				>
					<Tag />
					<span className="sr-only">Project cost</span>
					<UsdAmount usd={usd} />
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-3xl" surface="elevated">
				<DialogHeader>
					<DialogTitle>Project cost</DialogTitle>
					<DialogDescription asChild>
						<div aria-live="polite">
							Total spent: <UsdAmount usd={usd} />
						</div>
					</DialogDescription>
				</DialogHeader>
				<DialogBody>
					<ProjectCostBreakdown />
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
