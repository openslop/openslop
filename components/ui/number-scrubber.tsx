"use client";

import type { IconComponent } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { SimpleTooltip } from "@/components/ui/tooltip";
import {
	useNumberScrub,
	type NumberScrubOptions,
} from "@/components/ui/use-number-scrub";
import { cn } from "@/lib/utils";

const LOOKS = {
	/** On the panel's toggle pill. */
	pill: {
		shell: "h-8 bg-media-toggle-bg text-media-toggle-fg",
		hover: "hover:bg-media-toggle-hover-bg",
		iconSize: ICON_SIZES.default,
	},
	/** Quiet among the inline controls of a header. */
	inline: {
		shell: "h-7 text-muted-foreground",
		hover: "hover:bg-button-hover hover:text-foreground",
		iconSize: ICON_SIZES.sm,
	},
};

/** Compact numeric field, dragged sideways or typed into; see useNumberScrub. */
export function NumberScrubber({
	label,
	tooltip,
	suffix = "",
	icon: Icon,
	look = "pill",
	className,
	...scrub
}: NumberScrubOptions & {
	label: string;
	/** Hover hint; defaults to the accessible label. */
	tooltip?: string;
	suffix?: string;
	icon?: IconComponent;
	look?: keyof typeof LOOKS;
	className?: string;
}) {
	const { editing, inputProps, scrubProps } = useNumberScrub(scrub);
	const { value, max = value } = scrub;

	const shell = cn(
		"focus-ring flex items-center gap-1.5 rounded-md px-2 transition-colors",
		LOOKS[look].shell,
		className,
	);
	// Reserving the widest value keeps a bounded box one size, whether it is
	// showing three digits, one, or an input.
	const valueWidth = `${String(max).length + suffix.length}ch`;
	const valueClassName = "text-right font-numeric text-label-xs";

	if (editing) {
		return (
			<div className={cn(shell, "ring-2 ring-ring")}>
				{Icon && <Icon size={LOOKS[look].iconSize} />}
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
					"cursor-ew-resize touch-none select-none",
					LOOKS[look].hover,
				)}
			>
				{Icon && <Icon size={LOOKS[look].iconSize} />}
				<span className={valueClassName} style={{ minWidth: valueWidth }}>
					{value}
					{suffix}
				</span>
			</div>
		</SimpleTooltip>
	);
}
