"use client";

import { useSlateSelector, useSlateStatic } from "slate-react";
import { AddButton } from "@/components/ui/add-button";
import { EmptyState } from "@/components/ui/empty-state";
import { InsertElement } from "@/components/ui/icon";
import { isScriptEmpty } from "@/lib/canvas/scenes";
import { insertElement } from "@/lib/canvas/insert-element";
import { AddElementMenu } from "./elements/add-element-menu";

export function CanvasEmptyState() {
	const editor = useSlateStatic();
	const empty = useSlateSelector(({ children }) => isScriptEmpty(children));
	if (!empty) return null;
	return (
		<div className="mt-3 flex items-start gap-2 border-t border-border pt-3">
			<div className="min-w-0 flex-1">
				<EmptyState
					icon={InsertElement}
					title="No elements yet"
					description="Elements you add show up here"
				/>
			</div>
			<AddElementMenu
				align="end"
				onAdd={(type) => insertElement(editor, type, [editor.children.length])}
			>
				<AddButton label="Add element" />
			</AddElementMenu>
		</div>
	);
}
