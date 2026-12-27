"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";

import { CloseButton } from "@/components/ui/close-button";
import { SectionTitle } from "@/components/ui/section-title";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { IconComponent } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";

function Popover({
	...props
}: React.ComponentProps<typeof PopoverPrimitive.Root>) {
	return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({
	...props
}: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
	return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverAnchor({
	...props
}: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
	return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

const LOOKS = {
	default:
		"rounded-md border border-border elevated-surface p-3 text-popover-foreground shadow-elevation-3",
	/** A status's details, in its color, as compact as the line it reports. */
	indicator:
		"rounded-md bg-indicator px-3 py-1.5 text-indicator-foreground shadow-elevation-3",
} as const;

function PopoverContent({
	className,
	look = "default",
	align = "center",
	sideOffset = 4,
	...props
}: React.ComponentProps<typeof PopoverPrimitive.Content> & {
	look?: keyof typeof LOOKS;
}) {
	return (
		<PopoverPrimitive.Portal>
			<PopoverPrimitive.Content
				data-slot="popover-content"
				align={align}
				sideOffset={sideOffset}
				// An open dialog's scroll lock cancels scrolling in portaled content.
				onWheel={(event) => event.stopPropagation()}
				onTouchMove={(event) => event.stopPropagation()}
				className={cn(
					"z-50 min-w-48 origin-(--radix-popover-content-transform-origin) outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
					LOOKS[look],
					className,
				)}
				{...props}
			/>
		</PopoverPrimitive.Portal>
	);
}

function PopoverClose({
	...props
}: React.ComponentProps<typeof PopoverPrimitive.Close>) {
	return <PopoverPrimitive.Close data-slot="popover-close" {...props} />;
}

/** A titled popover's first row: its icon and title, its action and a Close button, and a rule under them. */
function PopoverHeader({
	title,
	icon: Icon,
	action,
}: {
	title: string;
	icon?: IconComponent;
	action?: React.ReactNode;
}) {
	return (
		<>
			<div className="flex items-center justify-between text-foreground">
				<SectionTitle className="flex items-center gap-2">
					{Icon && <Icon size={ICON_SIZES.header} />}
					{title}
				</SectionTitle>
				<div className="flex items-center gap-1">
					{action}
					<PopoverClose asChild>
						<CloseButton />
					</PopoverClose>
				</div>
			</div>
			<Separator bleed />
		</>
	);
}

/** Read-only text a popover quotes, scrolling once it runs long. */
function PopoverText({ children }: { children: string }) {
	return (
		<p className="max-h-60 overflow-y-auto text-label wrap-break-word whitespace-pre-wrap text-muted-foreground">
			{children}
		</p>
	);
}

export {
	Popover,
	PopoverTrigger,
	PopoverContent,
	PopoverAnchor,
	PopoverClose,
	PopoverHeader,
	PopoverText,
};
