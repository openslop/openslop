"use client";

import { useRef, useState } from "react";
import { useSlateStatic } from "slate-react";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import { useIsMac } from "@/lib/components/use-is-mac";
import type { AttributeTarget } from "./attribute-target";
import { AttributeTrigger } from "./attribute-trigger";

type TextAttributePopoverProps = AttributeTarget & {
	value: string;
	tooltip: string;
	placeholder?: string;
	rows?: number;
};

export function TextAttributePopover({
	element,
	attrKey,
	value,
	label,
	tooltip,
	placeholder,
	rows = 3,
}: TextAttributePopoverProps) {
	const editor = useSlateStatic();
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState(value);
	const cancelRef = useRef(false);
	const saveKeys = useIsMac() ? "⌘↵" : "Ctrl+Enter";

	const commit = (next: string) => {
		if (next === value) return;
		mergeAttrs(editor, element.id, { [attrKey]: next });
	};

	const handleOpenChange = (next: boolean) => {
		if (next || cancelRef.current) setDraft(value);
		else commit(draft);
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
				sideOffset={4}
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
						if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
							commit(draft);
							setOpen(false);
						}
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
