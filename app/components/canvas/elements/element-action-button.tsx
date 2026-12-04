"use client";

import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { keepFocus } from "@/components/ui/keep-focus";
import { cn } from "@/lib/utils";

/** `labelled` collapses to icon-only on a narrow card; `icon` always is, its label in the tooltip. */
export type ElementActionLook = "labelled" | "icon";

export function ElementActionButton({
	icon,
	label,
	look = "labelled",
	tooltip = look === "icon" ? label : undefined,
	variant = "ghost",
	className,
	...props
}: Omit<ComponentProps<typeof Button>, "children" | "size" | "type"> & {
	icon: ReactNode;
	label: string;
	look?: ElementActionLook;
}) {
	return (
		<Button
			type="button"
			variant={variant}
			size={look === "icon" ? "icon-sm" : "sm"}
			className={cn("shrink-0", className)}
			aria-label={label}
			tooltip={tooltip}
			onMouseDown={keepFocus}
			{...props}
		>
			{icon}
			{look === "labelled" && (
				<span className="@max-sm/element:hidden">{label}</span>
			)}
		</Button>
	);
}
