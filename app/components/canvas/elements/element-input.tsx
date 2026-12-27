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
import { useUploadLock } from "./upload-lock";

const LOOKS = {
	card: {
		box: "rounded-md bg-element-input px-3 py-2",
		placeholder: "top-2",
	},
	panel: {
		box: "flex min-h-32 flex-col rounded-xl bg-input p-3",
		placeholder: "top-3",
	},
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
				"relative min-w-0 border border-transparent transition-colors hover:border-element-input-border-hover focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
				LOOKS[look].box,
				className,
			)}
		>
			{getElementText(element) === ZERO_WIDTH_SPACE && (
				<div
					className={cn(
						"pointer-events-none absolute inset-x-3 text-start text-label leading-relaxed text-muted-foreground select-none",
						LOOKS[look].placeholder,
					)}
				>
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
			{footer && (
				<div
					contentEditable={false}
					className="mt-auto flex flex-wrap gap-2 pt-3 select-none"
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
			fold={selected && focused ? "open" : "clamped"}
			dir={dir}
			lock={unlockButton}
			className="flex-1"
		>
			{children}
		</ElementInput>
	);
}
