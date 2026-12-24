"use client";

import type { IconComponent } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { SimpleTooltip } from "@/components/ui/tooltip";
import {
	useNumberScrub,
	type NumberScrubOptions,
} from "@/components/ui/use-number-scrub";
import { cn } from "@/lib/utils";

/** Compact numeric field on the panel's toggle pill; see useNumberScrub. */
export function NumberScrubber({
	label,
	tooltip,
	suffix = "",
	icon: Icon,
	className,
	...scrub
}: NumberScrubOptions & {
	label: string;
	/** Hover hint; defaults to the accessible label. */
	tooltip?: string;
	suffix?: string;
	icon?: IconComponent;
	className?: string;
}) {
	const { editing, inputProps, scrubProps } = useNumberScrub(scrub);
	const { value, max = value } = scrub;

	const shell = cn(
		"focus-ring flex h-8 items-center gap-1.5 rounded-md bg-media-toggle-bg px-2 text-media-toggle-fg transition-colors",
		className,
	);
	// Reserving the widest value keeps a bounded box one size, whether it is
	// showing three digits, one, or an input.
	const valueWidth = `${String(max).length + suffix.length}ch`;
	const valueClassName = "text-right font-numeric text-label-xs";

	if (editing) {
		return (
			<div className={cn(shell, "ring-2 ring-ring")}>
				{Icon && <Icon size={ICON_SIZES.default} />}
				<input
					{...inputProps}
					aria-label={label}
					style={{ width: valueWidth }}
					className={cn(valueClassName, "bg-transparent outline-none")}
				/>
			</div>
		);
	}

	return (
		<SimpleTooltip label={tooltip ?? label}>
			<div
				{...scrubProps}
				tabIndex={0}
				aria-label={label}
				aria-valuetext={`${value}${suffix}`}
				className={cn(
					shell,
					"cursor-ew-resize touch-none select-none hover:bg-media-toggle-hover-bg",
				)}
			>
				{Icon && <Icon size={ICON_SIZES.default} />}
				<span className={valueClassName} style={{ minWidth: valueWidth }}>
					{value}
					{suffix}
				</span>
			</div>
		</SimpleTooltip>
	);
}
