"use client";

import compact from "lodash/compact";
import { useState, type ComponentProps, type ReactNode } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Maximize2,
	MoreVertical,
	Trash2,
	X,
	type IconComponent,
} from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { Toolbar, ToolbarButton } from "@/components/ui/toolbar";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { MediaViewerDialog, type MediaViewerProps } from "./media-viewer";
import { REVEAL_ON_HOVER } from "./reveal-on-hover";

/** What choosing a tile's face (`group/tile`) does. */
export type TilePrimary = {
	label: string;
	icon: IconComponent;
	onSelect: () => void;
};

/** The whole face as one button, under the media scrim on hover with its icon in the middle. */
export function TilePrimaryAction({
	label,
	icon: Icon,
	onSelect,
}: TilePrimary) {
	return (
		<SimpleTooltip label={label}>
			<button
				type="button"
				onClick={onSelect}
				onMouseDown={keepFocus}
				aria-label={label}
				className="focus-ring absolute inset-0 flex items-center justify-center bg-on-media/55 text-on-media-foreground opacity-0 transition group-hover/tile:opacity-100 focus-visible:opacity-100 focus-visible:ring-inset"
			>
				<Icon size={ICON_SIZES.header} className="@max-[6rem]/tile:size-3" />
			</button>
		</SimpleTooltip>
	);
}

export function TileCorner({
	children,
	position = "top-right",
}: {
	children: ReactNode;
	position?: "top-right" | "bottom-right";
}) {
	return (
		<div
			className={
				position === "bottom-right"
					? "absolute right-1 bottom-1 z-30 flex items-center gap-1 empty:hidden @max-[6rem]/tile:right-0.5 @max-[6rem]/tile:bottom-0.5"
					: "absolute top-1 right-1 z-30 flex items-center gap-1 empty:hidden @max-[6rem]/tile:top-0.5 @max-[6rem]/tile:right-0.5"
			}
		>
			{children}
		</div>
	);
}

type TileAction = {
	text: string;
	ariaLabel: string;
	icon: IconComponent;
	onSelect: () => void;
	destructive?: boolean;
};

export function TileActions({
	name,
	onRemove,
	removeFrom,
	onDelete,
	menu,
}: {
	name: string;
	onRemove?: () => void;
	/** What Remove takes the tile off, when its label should say. */
	removeFrom?: string;
	onDelete?: () => void;
	menu?: ReactNode;
}) {
	const from = removeFrom ? ` from ${removeFrom}` : "";
	const actions = compact<TileAction>([
		onRemove && {
			text: `Remove${from}`,
			ariaLabel: `Remove ${name}${from}`,
			icon: X,
			onSelect: onRemove,
		},
		onDelete && {
			text: "Delete",
			ariaLabel: `Delete ${name}`,
			icon: Trash2,
			onSelect: onDelete,
			destructive: true,
		},
	]);
	if (!menu && actions.length === 0) return null;
	const [onlyAction] = actions;
	const showsSingleButton = !menu && actions.length === 1;
	return (
		<Toolbar variant="tile" className={REVEAL_ON_HOVER.tile}>
			{showsSingleButton ? (
				<TileToolbarButton
					label={onlyAction.ariaLabel}
					tooltip={onlyAction.text}
					tone={onlyAction.destructive ? "destructive" : undefined}
					onClick={onlyAction.onSelect}
				>
					<onlyAction.icon size={ICON_SIZES.header} />
				</TileToolbarButton>
			) : (
				<DropdownMenu modal={false}>
					<DropdownMenuTrigger asChild>
						<TileToolbarButton
							label={`More actions for ${name}`}
							tooltip="More actions"
						>
							<MoreVertical size={ICON_SIZES.header} />
						</TileToolbarButton>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="min-w-40">
						{menu}
						{actions.map((action) => (
							<TileMenuItem
								key={action.text}
								icon={action.icon}
								variant={action.destructive ? "destructive" : undefined}
								onSelect={action.onSelect}
							>
								{action.text}
							</TileMenuItem>
						))}
					</DropdownMenuContent>
				</DropdownMenu>
			)}
		</Toolbar>
	);
}

export function TileMenuItem({
	icon: Icon,
	children,
	...props
}: ComponentProps<typeof DropdownMenuItem> & { icon: IconComponent }) {
	return (
		<DropdownMenuItem {...props}>
			<Icon />
			{children}
		</DropdownMenuItem>
	);
}

function TileToolbarButton({
	label,
	tooltip,
	...props
}: ComponentProps<typeof ToolbarButton> & { label: string; tooltip: string }) {
	return (
		<SimpleTooltip label={tooltip}>
			<ToolbarButton aria-label={label} onMouseDown={keepFocus} {...props} />
		</SimpleTooltip>
	);
}

/** The large view of `viewed`: its face action, its menu item, and the dialog that outlives the menu closing. */
export function useViewLarger(viewed: MediaViewerProps) {
	const [open, setOpen] = useState(false);
	const show = () => setOpen(true);
	return {
		primary: {
			label: `View ${viewed.name} larger`,
			icon: Maximize2,
			onSelect: show,
		} satisfies TilePrimary,
		menuItem: (
			<TileMenuItem icon={Maximize2} onSelect={show}>
				View larger
			</TileMenuItem>
		),
		dialog: (
			<MediaViewerDialog {...viewed} open={open} onOpenChange={setOpen} />
		),
	};
}
