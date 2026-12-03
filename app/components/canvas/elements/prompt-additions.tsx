"use client";

import isEqual from "lodash/isEqual";
import without from "lodash/without";
import { useSlateSelector, useSlateStatic } from "slate-react";
import { Button } from "@/components/ui/button";
import { keepFocus } from "@/components/ui/keep-focus";
import {
	Popover,
	PopoverContent,
	PopoverHeader,
	PopoverTrigger,
} from "@/components/ui/popover";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import type { GeneratedElement } from "@/lib/canvas/types";
import {
	EXCLUDED_ADDITIONS_ATTR,
	excludedAdditions,
	serializeExcludedAdditions,
} from "@/lib/connectors/attributes/prompt-additions";
import {
	promptAdditions,
	type ShownAddition,
} from "@/lib/generation/prompt-additions";
import { useBuildContext } from "@/lib/generation/use-build-context";
import { cn } from "@/lib/utils";
import { useAssetEditors } from "./asset-edit-context";
import { SwitchField } from "./named-asset/fields";

export type PromptAdditionsState = {
	additions: ShownAddition[];
	setIncluded: (name: string, included: boolean) => void;
};

/** Reads the canvas editor, so call it outside any scratch editor the prompt is typed in. */
export function usePromptAdditions(
	element: GeneratedElement,
): PromptAdditionsState {
	const editor = useSlateStatic();
	const buildContext = useBuildContext();
	const additions = useSlateSelector(
		() => promptAdditions(element, buildContext()),
		isEqual,
	);
	const setIncluded = (name: string, included: boolean) => {
		const rest = without(excludedAdditions(element), name);
		mergeAttrs(editor, element.id, {
			[EXCLUDED_ADDITIONS_ATTR]: serializeExcludedAdditions(
				included ? rest : [...rest, name],
			),
		});
	};
	return { additions, setIncluded };
}

function AdditionChip({
	addition: { name, label, text, asset, included },
	setIncluded,
}: {
	addition: ShownAddition;
	setIncluded: PromptAdditionsState["setIncluded"];
}) {
	const { editAsset } = useAssetEditors();
	const state = included ? "added to the prompt" : "left out of the prompt";
	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					type="button"
					variant="panel"
					size="2xs"
					aria-label={`${label}, ${state}`}
					tooltip={`${label}: ${state}`}
					onMouseDown={keepFocus}
					className={cn(!included && "line-through")}
				>
					{included ? "+" : "−"} {label}
				</Button>
			</PopoverTrigger>
			<PopoverContent align="start" aria-label={label} className="w-72">
				<PopoverHeader title={label} />
				<SwitchField
					label="Add to prompt"
					checked={included}
					onCheckedChange={(checked) => setIncluded(name, checked)}
				/>
				<p className="text-label whitespace-pre-wrap text-muted-foreground">
					{text}
				</p>
				{asset && (
					<Button
						type="button"
						variant="link"
						size="inline"
						className="self-start"
						onClick={() => editAsset(asset)}
					>
						Edit {label.toLowerCase()}
					</Button>
				)}
			</PopoverContent>
		</Popover>
	);
}

/** One quiet chip per plugin that adds to the prompt; nothing when none does. */
export function PromptAdditionChips({
	additions,
	setIncluded,
}: PromptAdditionsState) {
	if (additions.length === 0) return null;
	return (
		<div
			contentEditable={false}
			className="mt-1.5 flex flex-wrap gap-1 select-none"
		>
			{additions.map((addition) => (
				<AdditionChip
					key={addition.name}
					addition={addition}
					setIncluded={setIncluded}
				/>
			))}
		</div>
	);
}
