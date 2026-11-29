"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function toastWithUndo(message: string, undo: () => void): void {
	const id = toast(message, {
		action: (
			<Button
				variant="secondary"
				size="sm"
				onClick={() => {
					undo();
					toast.dismiss(id);
				}}
			>
				Undo
			</Button>
		),
	});
}
