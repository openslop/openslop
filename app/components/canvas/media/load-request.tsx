"use client";

import { MagicEdit } from "@/components/ui/icon";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { useElementHistorySelector } from "@/lib/generation/generation-queue-provider";
import type { ReadyMedia } from "@/lib/project/media";
import { TileMenuItem, type TilePrimary } from "../elements/tile-actions";
import { useMediaPanel } from "./media-panel-context";

/** Loads the request that made `item` back into its draft, when a draft made it. */
export function useLoadRequest(item: ReadyMedia): TilePrimary | undefined {
	const { reuse, draftIds } = useMediaPanel();
	const version = useElementHistorySelector((history) =>
		draftIds
			.flatMap((id) => history.get(id))
			.find(
				(version) =>
					version.state === "ready" &&
					getPrimaryUrl(version.result, item.kind) === item.url,
			),
	);
	return (
		version && {
			label: `Load the request that made ${item.name}`,
			icon: MagicEdit,
			onSelect: () => reuse(version),
		}
	);
}

export const LoadRequestItem = ({ onSelect }: TilePrimary) => (
	<TileMenuItem icon={MagicEdit} onSelect={onSelect}>
		Load request
	</TileMenuItem>
);
