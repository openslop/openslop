"use client";

import type { IconComponent } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { inlineControlClassName } from "@/components/ui/select-menu";
import { SimpleTooltip } from "@/components/ui/tooltip";
import {
	useNumberScrub,
	type NumberScrubOptions,
} from "@/components/ui/use-number-scrub";
import { cn } from "@/lib/utils";

const LOOKS = {
	pill: {
		shell:
			"focus-ring flex h-8 items-center gap-1.5 rounded-md bg-media-toggle-bg px-2 text-media-toggle-fg transition-colors hover:bg-media-toggle-hover-bg",
		value: "text-right text-label-xs",
		iconSize: ICON_SIZES.default,
	},
	inline: {
		shell: inlineControlClassName,
		value: "text-left",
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
	const styles = LOOKS[look];

	const shell = cn(styles.shell, className);
	// Reserving the widest value keeps a bounded box one size, whether it is
	// showing three digits, one, or an input.
	const valueWidth = `${String(max).length + suffix.length}ch`;
	const valueClassName = cn("font-numeric", styles.value);

	if (editing) {
		return (
			<div className={cn(shell, "ring-2 ring-ring")}>
				{Icon && <Icon size={styles.iconSize} />}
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
				className={cn(shell, "cursor-ew-resize touch-none select-none")}
			>
				{Icon && <Icon size={styles.iconSize} />}
				<span className={valueClassName} style={{ minWidth: valueWidth }}>
					{value}
					{suffix}
				</span>
			</div>
		</SimpleTooltip>
	);
}
