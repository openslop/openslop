import * as React from "react";
import { RadioGroup, Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/** The footprint every asset tile shares: a 16:9 face over a one-line caption, as wide as its grid's cell. */
function Thumbnail({
	className,
	asChild = false,
	fullWidth = false,
	...props
}: React.ComponentProps<"div"> & { asChild?: boolean; fullWidth?: boolean }) {
	const Comp = asChild ? Slot.Root : "div";
	return (
		<Comp
			data-slot="thumbnail"
			className={cn(
				"flex w-(--thumbnail-width,8rem) flex-col gap-1",
				fullWidth && "w-full",
				className,
			)}
			{...props}
		/>
	);
}

const thumbnailFaceVariants = cva(
	// An inset outline on an `after:` overlay, not a border, so it paints above full-bleed media and the 16:9 face stays 16:9.
	"relative flex aspect-video items-center justify-center overflow-hidden [content-visibility:auto] rounded-sm text-muted-foreground after:pointer-events-none after:absolute after:inset-0 after:rounded-sm after:outline after:-outline-offset-1 after:outline-border group-data-[state=checked]/thumbnail-radio:after:outline-accent group-data-[state=checked]/thumbnail-radio:ring-2 group-data-[state=checked]/thumbnail-radio:ring-accent",
	{
		variants: {
			look: {
				card: "bg-card",
				muted: "bg-muted",
			},
			selected: { true: "after:outline-accent ring-2 ring-accent" },
		},
		defaultVariants: { look: "card" },
	},
);

function ThumbnailFace({
	className,
	look,
	selected,
	...props
}: React.ComponentProps<"div"> & VariantProps<typeof thumbnailFaceVariants>) {
	return (
		<div
			data-slot="thumbnail-face"
			className={cn(thumbnailFaceVariants({ look, selected }), className)}
			{...props}
		/>
	);
}

function ThumbnailCaption({
	icon,
	className,
	children,
	...props
}: React.ComponentProps<"span"> & { icon?: React.ReactNode }) {
	return (
		<span
			data-slot="thumbnail-caption"
			className={cn(
				"flex items-center justify-center gap-1 text-badge text-muted-foreground",
				className,
			)}
			{...props}
		>
			{icon}
			<span className="truncate">{children}</span>
		</span>
	);
}

const thumbnailGridVariants = cva("grid gap-2 [--thumbnail-width:100%]", {
	variants: {
		columns: {
			1: "grid-cols-1",
			2: "grid-cols-2",
			3: "grid-cols-3",
			4: "grid-cols-4",
		},
	},
});

/** A popover's width, holding two thumbnails a row in a `columns={2}` grid. */
const THUMBNAIL_POPOVER_WIDTH = "w-72";

/** Thumbnails sharing a surface's width, `columns` to a row. */
function ThumbnailGrid({
	className,
	columns,
	...props
}: React.ComponentProps<"div"> &
	Required<VariantProps<typeof thumbnailGridVariants>>) {
	return (
		<div
			data-slot="thumbnail-grid"
			className={cn(thumbnailGridVariants({ columns }), className)}
			{...props}
		/>
	);
}

/** A {@link ThumbnailGrid} choosing one {@link ThumbnailRadio}, with arrow keys between them. */
function ThumbnailRadioGrid({
	className,
	columns,
	...props
}: React.ComponentProps<typeof RadioGroup.Root> &
	Required<VariantProps<typeof thumbnailGridVariants>>) {
	return (
		<RadioGroup.Root
			data-slot="thumbnail-grid"
			className={cn(thumbnailGridVariants({ columns }), className)}
			{...props}
		/>
	);
}

/** Its {@link ThumbnailFace} shows itself selected while checked. */
function ThumbnailRadio({
	className,
	...props
}: React.ComponentProps<typeof RadioGroup.Item>) {
	return (
		<Thumbnail asChild>
			<RadioGroup.Item
				className={cn("group/thumbnail-radio", className)}
				{...props}
			/>
		</Thumbnail>
	);
}

export {
	Thumbnail,
	ThumbnailCaption,
	ThumbnailFace,
	ThumbnailGrid,
	ThumbnailRadio,
	ThumbnailRadioGrid,
	THUMBNAIL_POPOVER_WIDTH,
};
