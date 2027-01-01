"use client";

import type { Editor } from "slate";
import { useSlateStatic } from "slate-react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "@/components/ui/icon";
import { removeNamedAsset } from "@/lib/canvas/asset-ops";
import { toastWithUndo } from "@/lib/toast-with-undo";

export function deleteNamedAsset(editor: Editor, name: string): void {
	toastWithUndo(`Deleted ${name}`, removeNamedAsset(editor, name));
}

export function DeleteNamedAssetButton({
	name,
	onDeleted,
}: {
	name: string;
	onDeleted: () => void;
}) {
	const editor = useSlateStatic();
	return (
		<Button
			type="button"
			variant="outline"
			size="sm"
			onClick={() => {
				deleteNamedAsset(editor, name);
				onDeleted();
			}}
			className="text-muted-foreground sm:mr-auto"
		>
			<Trash2 />
			Delete
		</Button>
	);
}
