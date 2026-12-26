"use client";

import { InlineMenuTrigger } from "@/components/ui/select-menu";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { PopoverHeader, PopoverTrigger } from "@/components/ui/popover";

export const UNSET = "—";

export const summaryOf = (label: string, value: string) =>
	`${label}: ${value || UNSET}`;

export const LEAD_AVATAR = { size: "xs", shape: "square" } as const;

/** The quiet button that opens an attribute's editor. */
export function AttributeTrigger({
	tooltip,
	lead,
	children,
}: {
	tooltip: string;
	/** Before the summary: an icon, or a preview of the pictures it holds. */
	lead?: React.ReactNode;
	children?: React.ReactNode;
}) {
	return (
		<SimpleTooltip label={tooltip}>
			<PopoverTrigger asChild>
				<InlineMenuTrigger aria-label={tooltip}>
					{lead}
					{children && <span className="min-w-0 truncate">{children}</span>}
				</InlineMenuTrigger>
			</PopoverTrigger>
		</SimpleTooltip>
	);
}

/** An attribute popover's title and action, over its editor. */
export function AttributePopoverSection({
	title,
	action,
	children,
}: {
	title: string;
	action: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<>
			<PopoverHeader title={title} action={action} />
			{children}
		</>
	);
}
