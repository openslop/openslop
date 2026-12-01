import type * as React from "react";

import { cn } from "@/lib/utils";

/** The reason a field was refused, read out the moment it appears. */
function FieldError({ className, ...props }: React.ComponentProps<"p">) {
	return (
		<p
			role="alert"
			data-slot="field-error"
			className={cn("text-label-xs text-destructive", className)}
			{...props}
		/>
	);
}

export { FieldError };
