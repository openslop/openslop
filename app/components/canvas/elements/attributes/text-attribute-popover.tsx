"use client";

import { useRef, useState } from "react";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useIsMac } from "@/lib/components/use-is-mac";
import { AttributeTrigger } from "./attribute-trigger";

type TextAttributePopoverProps = {
	value: string;
	onCommit: (value: string) => void;
	label: string;
	tooltip: string;
	placeholder?: string;
	rows?: number;
};

export function TextAttributePopover({
	value,
	onCommit,
	label,
	tooltip,
	placeholder,
	rows = 3,
}: TextAttributePopoverProps) {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState(value);
	const cancelRef = useRef(false);
	const saveKeys = useIsMac() ? "⌘↵" : "Ctrl+Enter";

	const handleOpenChange = (next: boolean) => {
		if (next || cancelRef.current) setDraft(value);
		else if (draft !== value) onCommit(draft);
		cancelRef.current = false;
		setOpen(next);
	};

	return (
		<Popover open={open} onOpenChange={handleOpenChange}>
			<AttributeTrigger tooltip={tooltip}>
				{value || <span className="opacity-50">— add</span>}
			</AttributeTrigger>
			<PopoverContent
				align="start"
				aria-label={label}
				onEscapeKeyDown={() => {
					cancelRef.current = true;
				}}
				className="w-72 p-1.5"
			>
				<Textarea
					size="sm"
					autoFocus
					rows={rows}
					value={draft}
					aria-label={label}
					placeholder={placeholder}
					onChange={(e) => setDraft(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter" && (e.metaKey || e.ctrlKey))
							handleOpenChange(false);
					}}
					className="resize-none"
				/>
				<div className="mt-1 px-1 text-badge text-muted-foreground">
					{saveKeys} to save · esc to cancel
				</div>
			</PopoverContent>
		</Popover>
	);
}
