"use client";

import type { ReactNode } from "react";
import { Editor, Transforms } from "slate";
import { ReactEditor, useSlateStatic } from "slate-react";
import { ZERO_WIDTH_SPACE } from "@/lib/canvas/constants";
import { getElementText } from "@/lib/canvas/osml-serializer";
import type { ContentElement } from "@/lib/canvas/types";
import { cn } from "@/lib/utils";
import { ELEMENT_CONFIGS } from "./element-configs";
import {
	PromptAdditionChips,
	usePromptAdditions,
	type PromptAdditionsState,
} from "./prompt-additions";
import { useUploadLock } from "./upload-lock";

const LOOKS = {
	card: "bg-element-input",
	panel: "bg-input",
} as const;

/** The box an element's prompt is typed in, with its placeholder while empty; `panel` matches the side panel's fields. */
export function ElementInput({
	element,
	look = "card",
	dir,
	lock,
	additions,
	children,
}: {
	element: ContentElement;
	look?: keyof typeof LOOKS;
	dir?: string;
	/** Shown over the prompt, which stays read-only while it is. */
	lock?: ReactNode;
	/** What plugins add to the prompt, shown under it. */
	additions?: PromptAdditionsState;
	children: ReactNode;
}) {
	const locked = Boolean(lock);
	return (
		<div
			dir={dir}
			className={cn(
				"relative min-w-0 rounded-xl border border-transparent px-3 py-2.5 transition-colors hover:border-element-input-border-hover focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
				LOOKS[look],
			)}
		>
			{getElementText(element) === ZERO_WIDTH_SPACE && (
				<div className="pointer-events-none absolute top-2.5 inset-s-3 text-start text-label text-muted-foreground select-none">
					{ELEMENT_CONFIGS[element.type].placeholder}
				</div>
			)}
			<div
				contentEditable={locked ? false : undefined}
				className={cn(
					"overflow-hidden text-start text-label leading-relaxed transition-opacity duration-200",
					locked ? "text-muted-foreground opacity-40" : "text-foreground",
				)}
			>
				{children}
			</div>
			{additions && <PromptAdditionChips {...additions} />}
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
	const additions = usePromptAdditions(element);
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
			dir={dir}
			lock={unlockButton}
			additions={additions}
		>
			{children}
		</ElementInput>
	);
}
