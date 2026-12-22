"use client";

import { MagicEdit } from "@/components/ui/icon";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { useElementHistoryStore } from "@/lib/generation/generation-queue-provider";
import type { MediaItem } from "@/lib/project/media";
import { toastError } from "@/lib/toast-error";
import { TileMenuItem, type TilePrimary } from "../elements/tile-actions";
import { useMediaPanel } from "./media-panel-context";

/** Loads the request that made `item` back into its draft, when a draft made it. */
export function useLoadRequest({
	name,
	kind,
	url,
	draftId,
}: MediaItem): TilePrimary | undefined {
	const { reuse } = useMediaPanel();
	const history = useElementHistoryStore();
	if (!draftId) return undefined;
	const load = async () => {
		await history.load(draftId);
		const version = history
			.get(draftId)
			.find(({ result }) => getPrimaryUrl(result, kind) === url);
		if (!version)
			throw new Error(`The request that made ${name} is not in its history`);
		reuse(version);
	};
	return {
		label: `Load the request that made ${name}`,
		icon: MagicEdit,
		onSelect: () =>
			void load().catch((error: unknown) =>
				toastError(error, "Could not load the request"),
			),
	};
}

export const LoadRequestItem = ({ onSelect }: TilePrimary) => (
	<TileMenuItem icon={MagicEdit} onSelect={onSelect}>
		Load request
	</TileMenuItem>
);
