"use client";

import type * as React from "react";
import { Separator as SeparatorPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

/** Runs edge to edge inside a `p-3` surface, past the padding its siblings sit in. */
const BLEED = "-mx-3 my-2 data-[orientation=horizontal]:w-[calc(100%+1.5rem)]";

const FADE =
	"data-[orientation=horizontal]:mask-x-from-70% data-[orientation=vertical]:mask-y-from-70%";

function Separator({
	className,
	bleed = false,
	fade = false,
	orientation = "horizontal",
	decorative = true,
	...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root> & {
	bleed?: boolean;
	fade?: boolean;
}) {
	return (
		<SeparatorPrimitive.Root
			data-slot="separator"
			decorative={decorative}
			orientation={orientation}
			className={cn(
				"shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px",
				fade && FADE,
				bleed && BLEED,
				className,
			)}
			{...props}
		/>
	);
}

export { Separator };
