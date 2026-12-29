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
import { cn } from "@/lib/utils";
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
				<Icon size={ICON_SIZES.header} className="@max-tile-sm/tile:size-3" />
			</button>
		</SimpleTooltip>
	);
}

const CORNERS = {
	"top-right": "top-1 @max-tile-sm/tile:top-0.5",
	"bottom-right": "bottom-1 @max-tile-sm/tile:bottom-0.5",
} as const;

export function TileCorner({
	children,
	position = "top-right",
}: {
	children: ReactNode;
	position?: keyof typeof CORNERS;
}) {
	return (
		<div
			className={cn(
				"absolute right-1 z-30 flex items-center gap-1 empty:hidden @max-tile-sm/tile:right-0.5",
				CORNERS[position],
			)}
		>
			{children}
		</div>
	);
}

/** What a tile can do from its face or its ⋮, where `text` is enough because the menu names the tile. */
export type TileAction = TilePrimary & { text: string; destructive?: boolean };

export function TileActions({
	name,
	onRemove,
	removeFrom,
	onDelete,
	menuActions = [],
	menu,
}: {
	name: string;
	onRemove?: () => void;
	/** What Remove takes the tile off, when its label should say. */
	removeFrom?: string;
	onDelete?: () => void;
	/** Always in the ⋮, even alone. */
	menuActions?: TileAction[];
	menu?: ReactNode;
}) {
	const from = removeFrom ? ` from ${removeFrom}` : "";
	const actions = compact<TileAction>([
		onRemove && {
			text: `Remove${from}`,
			label: `Remove ${name}${from}`,
			icon: X,
			onSelect: onRemove,
		},
		onDelete && {
			text: "Delete",
			label: `Delete ${name}`,
			icon: Trash2,
			onSelect: onDelete,
			destructive: true,
		},
	]);
	const needsMenu = Boolean(menu) || menuActions.length > 0;
	if (!needsMenu && actions.length === 0) return null;
	const [onlyAction] = actions;
	const showsSingleButton = !needsMenu && actions.length === 1;
	return (
		<Toolbar variant="tile" className={REVEAL_ON_HOVER.tile}>
			{showsSingleButton ? (
				<TileToolbarButton
					label={onlyAction.label}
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
						{menuActions.map((action) => (
							<TileActionItem key={action.text} {...action} />
						))}
						{menu}
						{actions.map((action) => (
							<TileActionItem key={action.text} {...action} />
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

export function TileActionItem({
	text,
	icon,
	onSelect,
	destructive,
}: TileAction) {
	return (
		<TileMenuItem
			icon={icon}
			variant={destructive ? "destructive" : undefined}
			onSelect={onSelect}
		>
			{text}
		</TileMenuItem>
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

/** The large view of `viewed`: the action that opens it, and the dialog that outlives the menu closing. */
export function useViewLarger(viewed: MediaViewerProps) {
	const [open, setOpen] = useState(false);
	return {
		action: {
			text: "View larger",
			label: `View ${viewed.name} larger`,
			icon: Maximize2,
			onSelect: () => setOpen(true),
		} satisfies TileAction,
		dialog: (
			<MediaViewerDialog {...viewed} open={open} onOpenChange={setOpen} />
		),
	};
}
