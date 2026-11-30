import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** One row of a list in a panel or a dialog: flat, with no shadow, so a list reads as content, not as floating panes. */
export function Tile({
	className,
	asChild = false,
	...props
}: ComponentProps<"div"> & { asChild?: boolean }) {
	const Comp = asChild ? Slot.Root : "div";
	return (
		<Comp
			data-slot="tile"
			className={cn(
				"flex flex-col gap-3 rounded-xl border border-border bg-element-card p-3",
				className,
			)}
			{...props}
		/>
	);
}
