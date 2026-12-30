import type { ReactNode } from "react";
import { MEDIA_KINDS } from "./media-kinds";
import { ThumbnailCaption } from "@/components/ui/thumbnail";
import { TileActions, TileCorner } from "./tile-actions";

/** An audio asset a row wide: its name over what it plays, with the ⋮ of a tile's actions. */
export function AudioCard({
	name,
	menu,
	onDelete,
	children,
}: {
	name: string;
	menu?: ReactNode;
	onDelete?: () => void;
	children: ReactNode;
}) {
	return (
		<div className="group/tile @container/tile relative col-span-full flex flex-col gap-1">
			<ThumbnailCaption
				title={name}
				icon={<MEDIA_KINDS.audio.Icon size={10} />}
				className="justify-start text-panel-label"
			>
				{name}
			</ThumbnailCaption>
			<div className="relative flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1">
				{children}
			</div>
			<TileCorner>
				<TileActions name={name} menu={menu} onDelete={onDelete} />
			</TileCorner>
		</div>
	);
}
