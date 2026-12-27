import type { ComponentProps } from "react";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";

export function HeaderIconButton({
	variant = "quiet",
	...props
}: ComponentProps<typeof TooltipIconButton>) {
	return (
		<TooltipIconButton
			size="sm"
			variant={variant}
			onMouseDown={keepFocus}
			{...props}
		/>
	);
}
