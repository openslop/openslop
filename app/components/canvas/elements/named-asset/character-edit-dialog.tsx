"use client";

import { useSlateStatic } from "slate-react";
import { ensureAsset, removeAsset } from "@/lib/canvas/asset-ops";
import { useAsset } from "@/lib/canvas/use-assets";
import type { AssetType } from "@/lib/canvas/types";
import { toastWithUndo } from "@/lib/toast-with-undo";
import { AppearanceEditor } from "./appearance-editor";
import { AssetDialog } from "./asset-dialog";
import { DeleteNamedAssetButton } from "../delete-asset";
import { SwitchField } from "./fields";
import { VoiceEditor } from "./voice-editor";

const LAST_PART = "A character needs an avatar or a voice";

export function CharacterEditDialog({
	name,
	onClose,
}: {
	name: string;
	onClose: () => void;
}) {
	const editor = useSlateStatic();
	const avatar = useAsset("asset_avatar", name);
	const voice = useAsset("asset_voice", name);
	const toggle = (type: AssetType, label: string) => (on: boolean) =>
		on
			? ensureAsset(editor, type, name)
			: toastWithUndo(
					`Removed ${name}'s ${label}`,
					removeAsset(editor, type, name),
				);

	return (
		<AssetDialog
			title={name}
			description={
				avatar
					? "Edits save automatically. Regenerate the avatar after changing the appearance."
					: "Edits save automatically."
			}
			onClose={onClose}
			actions={<DeleteNamedAssetButton name={name} onDeleted={onClose} />}
		>
			<SwitchField
				label="Avatar"
				checked={avatar !== undefined}
				lockedReason={voice ? undefined : LAST_PART}
				onCheckedChange={toggle("asset_avatar", "avatar")}
			/>
			{avatar && (
				<AppearanceEditor
					name={name}
					element={avatar}
					modelLabel="Avatar model"
				/>
			)}
			<SwitchField
				label="Voice"
				checked={voice !== undefined}
				lockedReason={avatar ? undefined : LAST_PART}
				onCheckedChange={toggle("asset_voice", "voice")}
			/>
			{voice && <VoiceEditor element={voice} />}
		</AssetDialog>
	);
}
