"use client";

import * as React from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

function TooltipProvider({
	delayDuration = 0,
	disableHoverableContent = true,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
	return (
		<TooltipPrimitive.Provider
			data-slot="tooltip-provider"
			delayDuration={delayDuration}
			disableHoverableContent={disableHoverableContent}
			{...props}
		/>
	);
}

function Tooltip({
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
	return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

/** Focus a popover, dialog or menu moves in on opening isn't a keyboard user arriving, so only visible focus opens the tooltip. */
function TooltipTrigger({
	onFocus,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
	return (
		<TooltipPrimitive.Trigger
			data-slot="tooltip-trigger"
			onFocus={(event) => {
				onFocus?.(event);
				if (!event.currentTarget.matches(":focus-visible"))
					event.preventDefault();
			}}
			{...props}
		/>
	);
}

function TooltipContent({
	className,
	sideOffset = 6,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
	return (
		<TooltipPrimitive.Portal>
			<TooltipPrimitive.Content
				data-slot="tooltip-content"
				sideOffset={sideOffset}
				className={cn(
					"z-50 rounded-md bg-primary px-2.5 py-1 text-badge text-primary-foreground shadow-elevation-3 animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
					className,
				)}
				{...props}
			/>
		</TooltipPrimitive.Portal>
	);
}

/**
 * Convenience wrapper for the common case: a single trigger element with a
 * plain text label. Use the primitives directly when the content or trigger
 * needs customization.
 */
function SimpleTooltip({
	label,
	side,
	children,
	...props
}: Omit<React.ComponentProps<typeof TooltipPrimitive.Root>, "children"> & {
	label: React.ReactNode;
	side?: React.ComponentProps<typeof TooltipContent>["side"];
	children: React.ReactNode;
}) {
	return (
		<Tooltip {...props}>
			<TooltipTrigger asChild>{children}</TooltipTrigger>
			<TooltipContent side={side}>{label}</TooltipContent>
		</Tooltip>
	);
}

export {
	TooltipProvider,
	Tooltip,
	TooltipTrigger,
	TooltipContent,
	SimpleTooltip,
};
