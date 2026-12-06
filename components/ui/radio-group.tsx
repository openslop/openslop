"use client";

import type * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

function RadioGroup({
	className,
	...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
	return (
		<RadioGroupPrimitive.Root
			data-slot="radio-group"
			className={cn("grid gap-2", className)}
			{...props}
		/>
	);
}

function RadioGroupItem({
	className,
	...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
	return (
		<RadioGroupPrimitive.Item
			data-slot="radio-group-item"
			className={cn(
				"peer flex size-4 shrink-0 items-center justify-center rounded-full border border-muted-foreground transition-colors focus-ring data-[state=checked]:border-foreground unavailable:cursor-not-allowed unavailable:opacity-50",
				className,
			)}
			{...props}
		>
			<RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-foreground" />
		</RadioGroupPrimitive.Item>
	);
}

/** A choice drawn as a card: the whole card picks it, its radio sits top right. */
function RadioCard({
	value,
	className,
	children,
	...props
}: React.ComponentProps<"label"> & { value: string }) {
	return (
		<label
			data-slot="radio-card"
			className={cn(
				"composer-outline-checked relative flex cursor-pointer flex-col gap-3 rounded-md border border-border bg-element-card p-3 transition-colors hover:bg-button-hover has-data-[state=checked]:border-transparent",
				className,
			)}
			{...props}
		>
			<RadioGroupItem value={value} className="absolute top-3 right-3" />
			{children}
		</label>
	);
}

/** A choice drawn as a row: radio first, then whatever names it. Selection takes `.composer-outline`. */
function RadioRow({
	value,
	className,
	children,
	...props
}: React.ComponentProps<"label"> & { value: string }) {
	return (
		<label
			data-slot="radio-row"
			className={cn(
				"composer-outline-checked relative flex cursor-pointer items-center gap-3 rounded-md border border-border bg-element-card p-2 transition-colors hover:bg-button-hover has-data-[state=checked]:border-transparent",
				className,
			)}
			{...props}
		>
			<RadioGroupItem value={value} />
			{children}
		</label>
	);
}

export { RadioGroup, RadioGroupItem, RadioCard, RadioRow };
