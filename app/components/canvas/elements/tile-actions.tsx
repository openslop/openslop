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
	Play,
	Stop,
	Trash2,
	X,
	type IconComponent,
} from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { Toolbar, ToolbarButton } from "@/components/ui/toolbar";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";
import { MediaViewerDialog, type Viewed } from "./media-viewer";

// Touch has no hover, so there the controls always show.
const REVEAL_ON_HOVER =
	"opacity-0 group-hover/tile:opacity-100 focus-within:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:opacity-100";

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
				<Icon size={ICON_SIZES.header} />
			</button>
		</SimpleTooltip>
	);
}

export function TileCorner({ children }: { children: ReactNode }) {
	return (
		<div className="absolute top-1 right-1 z-30 flex items-center gap-1 empty:hidden">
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
		<Toolbar
			variant="tile"
			className={cn("transition-opacity", REVEAL_ON_HOVER)}
		>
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

/** The large view of `viewed`: its menu item, and the dialog that outlives the menu closing. */
export function useViewLarger(viewed: Viewed | undefined) {
	const [open, setOpen] = useState(false);
	const show = () => setOpen(true);
	return viewed
		? {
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
			}
		: { primary: undefined, menuItem: null, dialog: null };
}

/** Plays a tile's video in place with no controls, back to its still when stopped or done; the face plays and stops it. */
export function useTilePlayer(src: string | undefined, name: string) {
	const [playing, setPlaying] = useState(false);
	if (!src) return { primary: undefined, video: null };
	const stop = () => setPlaying(false);
	const primary: TilePrimary = {
		label: `${playing ? "Stop" : "Play"} ${name}`,
		icon: playing ? Stop : Play,
		onSelect: () => setPlaying((was) => !was),
	};
	return {
		primary,
		video: playing && (
			<video
				src={src}
				autoPlay
				onEnded={stop}
				onError={(event) => {
					stop();
					toastError(
						event.currentTarget.error?.message || "the file could not load",
						"Could not play video",
					);
				}}
				className="pointer-events-none absolute inset-0 size-full object-cover"
			/>
		),
	};
}
