import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
	"inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border font-medium whitespace-nowrap [&_svg]:pointer-events-none [&_svg]:shrink-0",
	{
		variants: {
			variant: {
				default: "border-transparent bg-secondary text-secondary-foreground",
				outline: "border-border text-foreground",
				accent: "border-transparent bg-accent text-accent-foreground",
				success: "border-transparent bg-success text-success-foreground",
				caution: "border-transparent bg-caution text-caution-foreground",
				destructive:
					"border-transparent bg-destructive text-destructive-foreground",
				new: "border-transparent bg-accent-soft text-accent",
				tertiary: "border-transparent bg-tertiary text-tertiary-foreground",
				subtle: "border-transparent bg-foreground/10 text-foreground",
				muted: "border-transparent bg-muted text-muted-foreground",
				indicator:
					"rounded border-transparent bg-indicator text-indicator-foreground",
				/** `muted` with a hairline, for a pill that stands alone in chrome. */
				mutedOutline: "rounded border-border bg-muted text-foreground",
				onMedia:
					"border-transparent bg-on-media/70 text-on-media-foreground shadow-elevation-1",
			},
			size: {
				default: "px-2 py-0.5 text-label [&_svg:not([class*='size-'])]:size-3",
				xs: "h-6 gap-1 px-2 text-label [&_.icon]:size-3",
				/** `xs` at 11px, to sit beside a card header's chips. */
				xsLabel: "h-6 gap-1 px-2 text-label-xs [&_.icon]:size-3",
				/** Toolbar height, to sit beside `sm` buttons. */
				lg: "h-8 gap-2 rounded-lg px-2.5 text-label-xs",
				sm: "gap-1 px-1.5 py-0 text-badge-xs [&_.icon]:size-2.5 [&_svg:not([class*='size-'])]:size-2.5",
				/** A bare number, small enough to sit on a corner of an icon button. */
				count:
					"h-3 min-w-3 border-0 px-0.5 font-numeric text-badge-xs leading-none",
				icon: "size-6 rounded-md p-0 [&_svg:not([class*='size-'])]:size-4",
				inline:
					"h-4.5 max-w-48 rounded border-0 px-1 text-label leading-4.5 font-normal has-data-[slot=avatar]:pl-0 [&_svg:not([class*='size-'])]:size-3 [&>.icon]:size-3",
				/** `inline` at 11px, for chips set inside 11px rows. */
				inlineXs:
					"h-4.5 max-w-48 rounded border-0 px-1 text-label-xs leading-4.5 font-normal has-data-[slot=avatar]:pl-0 [&_svg:not([class*='size-'])]:size-3 [&>.icon]:size-3",
				// `inline` at the 10px badge size, for chips set inside 10px text
				inlineSm:
					"h-4.5 max-w-48 rounded border-0 px-1 text-badge leading-4.5 font-normal has-data-[slot=avatar]:pl-0 [&_svg:not([class*='size-'])]:size-3 [&>.icon]:size-3",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

function Badge({
	className,
	variant,
	size,
	asChild = false,
	...props
}: React.ComponentProps<"span"> &
	VariantProps<typeof badgeVariants> & {
		asChild?: boolean;
	}) {
	const Comp = asChild ? Slot.Root : "span";
	return (
		<Comp
			data-slot="badge"
			className={cn(badgeVariants({ variant, size, className }))}
			{...props}
		/>
	);
}

export { Badge, badgeVariants };
