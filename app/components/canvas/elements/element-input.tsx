"use client";

import type { ReactNode } from "react";
import { Editor, Transforms } from "slate";
import {
	ReactEditor,
	useFocused,
	useSelected,
	useSlateStatic,
} from "slate-react";
import { ZERO_WIDTH_SPACE } from "@/lib/canvas/constants";
import { getElementText } from "@/lib/canvas/osml-serializer";
import type { ContentElement } from "@/lib/canvas/types";
import { cn } from "@/lib/utils";
import { ELEMENT_CONFIGS } from "./element-configs";
import { usePluginToggles } from "./plugin-toggles";
import { useUploadLock } from "./upload-lock";

const LOOKS = {
	card: "rounded-md bg-element-input",
	panel: "rounded-xl bg-input",
} as const;

const FOLDS = {
	fixed: "overflow-hidden",
	clamped: "line-clamp-2",
	open: "max-h-60 overflow-y-auto",
} as const;

/** The box an element's prompt is typed in, with its placeholder while empty; `panel` matches the side panel's fields. */
export function ElementInput({
	element,
	look = "card",
	fold = "fixed",
	dir,
	lock,
	footer,
	className,
	children,
}: {
	element: ContentElement;
	look?: keyof typeof LOOKS;
	fold?: keyof typeof FOLDS;
	dir?: string;
	className?: string;
	/** Shown over the prompt, which stays read-only while it is. */
	lock?: ReactNode;
	footer?: ReactNode;
	children: ReactNode;
}) {
	const locked = Boolean(lock);
	return (
		<div
			dir={dir}
			className={cn(
				"relative min-w-0 border border-transparent px-3 py-2 transition-colors hover:border-element-input-border-hover focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
				LOOKS[look],
				className,
			)}
		>
			{getElementText(element) === ZERO_WIDTH_SPACE && (
				<div className="pointer-events-none absolute top-2 inset-s-3 text-start text-label text-muted-foreground select-none">
					{ELEMENT_CONFIGS[element.type].placeholder}
				</div>
			)}
			<div
				contentEditable={locked ? false : undefined}
				className={cn(
					"text-start text-label leading-relaxed transition-opacity duration-200",
					FOLDS[fold],
					locked ? "text-muted-foreground opacity-40" : "text-foreground",
				)}
			>
				{children}
			</div>
			{footer && !locked && (
				<div
					contentEditable={false}
					className="mt-2 flex flex-wrap gap-2 select-none"
				>
					{footer}
				</div>
			)}
			{locked && (
				<div
					contentEditable={false}
					className="absolute inset-0 flex items-center justify-center select-none"
				>
					{lock}
				</div>
			)}
		</div>
	);
}

export function ElementPrompt({
	element,
	dir,
	children,
}: {
	element: ContentElement;
	dir?: string;
	children: ReactNode;
}) {
	const editor = useSlateStatic();
	const selected = useSelected();
	const focused = useFocused();
	const toggles = usePluginToggles(element, selected && focused);
	const open = (selected && focused) || toggles.popoverOpen;
	const unlockButton = useUploadLock(() => {
		Transforms.select(
			editor,
			Editor.end(editor, ReactEditor.findPath(editor, element)),
		);
		ReactEditor.focus(editor);
	});
	return (
		<ElementInput
			element={element}
			fold={open ? "open" : "clamped"}
			dir={dir}
			lock={unlockButton}
			footer={toggles.chips}
			className="flex-1"
		>
			{children}
		</ElementInput>
	);
}
