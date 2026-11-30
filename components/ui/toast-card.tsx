import type * as React from "react";
import { cn } from "@/lib/utils";

/** The surface of a custom sonner toast, on the popover look. */
export function ToastCard({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			className={cn(
				"flex items-center gap-3 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-elevation-5",
				className,
			)}
			{...props}
		/>
	);
}
