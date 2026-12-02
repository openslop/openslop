"use client";

import type * as React from "react";
import { Label as LabelPrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const labelVariants = cva(
	"flex items-center gap-2 font-medium text-foreground select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
	{
		variants: {
			size: {
				default: "text-body",
				sm: "text-label",
			},
		},
		defaultVariants: { size: "default" },
	},
);

function Label({
	className,
	size,
	...props
}: React.ComponentProps<typeof LabelPrimitive.Root> &
	VariantProps<typeof labelVariants>) {
	return (
		<LabelPrimitive.Root
			data-slot="label"
			className={cn(labelVariants({ size }), className)}
			{...props}
		/>
	);
}

export { Label };
