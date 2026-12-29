import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const fieldErrorVariants = cva("text-destructive", {
	variants: {
		size: {
			default: "text-label-xs",
			cta: "text-center text-body",
		},
	},
	defaultVariants: { size: "default" },
});

function FieldError({
	className,
	size,
	...props
}: React.ComponentProps<"p"> & VariantProps<typeof fieldErrorVariants>) {
	return (
		<p
			role="alert"
			data-slot="field-error"
			className={cn(fieldErrorVariants({ size }), className)}
			{...props}
		/>
	);
}

export { FieldError };
