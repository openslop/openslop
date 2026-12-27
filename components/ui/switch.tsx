"use client";

import type * as React from "react";
import { Switch as SwitchPrimitive } from "radix-ui";

import type { IconComponent } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { inlineControlClassName } from "@/components/ui/select-menu";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const LOOKS = {
	default: {
		root: "border-switch data-[state=checked]:bg-switch",
		thumb: "border-switch data-[state=unchecked]:bg-transparent",
	},
	inline: {
		root: "border-current data-[state=checked]:bg-current",
		thumb: "border-current data-[state=unchecked]:bg-transparent",
	},
};

function Switch({
	className,
	look = "default",
	...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
	look?: keyof typeof LOOKS;
}) {
	return (
		<SwitchPrimitive.Root
			data-slot="switch"
			className={cn(
				"peer inline-flex h-3 w-5.5 shrink-0 cursor-pointer items-center rounded-full border bg-transparent transition-colors focus-ring unavailable:cursor-not-allowed unavailable:opacity-50",
				LOOKS[look].root,
				className,
			)}
			{...props}
		>
			<SwitchPrimitive.Thumb
				data-slot="switch-thumb"
				className={cn(
					"pointer-events-none block size-3 rounded-full border bg-element-card transition-transform data-[state=unchecked]:-translate-x-px data-[state=checked]:translate-x-2.25",
					LOOKS[look].thumb,
				)}
			/>
		</SwitchPrimitive.Root>
	);
}

/** A switch after its icon, quiet among a row's inline controls. */
function InlineSwitch({
	icon: Icon,
	tooltip,
	...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
	icon: IconComponent;
	tooltip: string;
}) {
	return (
		<SimpleTooltip label={tooltip}>
			<label onMouseDown={keepFocus} className={inlineControlClassName}>
				<Icon size={ICON_SIZES.sm} />
				<Switch look="inline" {...props} />
			</label>
		</SimpleTooltip>
	);
}

export { InlineSwitch, Switch };
