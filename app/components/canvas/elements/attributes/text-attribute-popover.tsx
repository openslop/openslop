"use client";

import truncate from "lodash/truncate";
import { useRef, useState } from "react";
import { useSlateStatic } from "slate-react";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import { useIsMac } from "@/lib/components/use-is-mac";
import type { AttributeTarget } from "./attribute-target";
import { AttributeTrigger, summaryOf } from "./attribute-trigger";

type TextAttributePopoverProps = AttributeTarget & {
	value: string;
	placeholder?: string;
	rows?: number;
};

export function TextAttributePopover({
	element,
	attrKey,
	value,
	label,
	placeholder,
	rows = 3,
}: TextAttributePopoverProps) {
	const editor = useSlateStatic();
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState(value);
	const addLabel = `Add ${label.toLowerCase()}`;
	const cancelRef = useRef(false);
	const saveKeys = useIsMac() ? "⌘↵" : "Ctrl+Enter";

	const handleOpenChange = (next: boolean) => {
		if (next || cancelRef.current) setDraft(value);
		else if (draft !== value)
			mergeAttrs(editor, element.id, { [attrKey]: draft });
		cancelRef.current = false;
		setOpen(next);
	};

	return (
		<Popover open={open} onOpenChange={handleOpenChange}>
			<AttributeTrigger
				tooltip={value ? summaryOf(label, truncate(value)) : addLabel}
			>
				{value || <span className="opacity-50">{addLabel}</span>}
			</AttributeTrigger>
			<PopoverContent
				align="start"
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
