"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function toastUndoable(message: string, restore: () => void): void {
	const id = toast(message, {
		action: (
			<Button
				variant="secondary"
				size="sm"
				onClick={() => {
					restore();
					toast.dismiss(id);
				}}
			>
				Undo
			</Button>
		),
	});
}
