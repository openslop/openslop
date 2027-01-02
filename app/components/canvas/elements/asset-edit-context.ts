import { createRequiredContext } from "@/lib/components/create-required-context";
import type { AssetKind } from "@/lib/canvas/assets";
import type { EditableAssetType } from "@/lib/canvas/types";

export type NewNamedAsset = { kind?: AssetKind; name?: string };

export type AssetEditors = {
	/** Opens the asset's dialog, adding the asset first when there is none. */
	editAsset: (type: EditableAssetType, name?: string) => void;
	/** `onCreate` runs before the asset is added, which rebuilds the Media panel's prompt box. */
	openCreateNamedAsset: (
		preset?: NewNamedAsset,
		onCreate?: (name: string) => void,
	) => void;
};

export const [AssetEditContext, useAssetEditors] =
	createRequiredContext<AssetEditors>("AssetEditProvider");
