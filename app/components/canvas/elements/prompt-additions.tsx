"use client";

import isEqual from "lodash/isEqual";
import xor from "lodash/xor";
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
import { useAssetEditors } from "./asset-edit-context";
import { SwitchField } from "./named-asset/fields";

type PromptAdditionsState = {
	additions: ShownAddition[];
	toggle: (name: string) => void;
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
	const toggle = (name: string) =>
		mergeAttrs(editor, element.id, {
			[EXCLUDED_ADDITIONS_ATTR]: serializeExcludedAdditions(
				xor(excludedAdditions(element), [name]),
			),
		});
	return { additions, toggle };
}

function AdditionChip({
	addition: { name, label, text, asset, included },
	toggle,
}: {
	addition: ShownAddition;
	toggle: PromptAdditionsState["toggle"];
}) {
	const { editAsset } = useAssetEditors();
	const state = included ? "added to the prompt" : "excluded from the prompt";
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
				>
					{included ? `+ ${label}` : <s>− {label}</s>}
				</Button>
			</PopoverTrigger>
			<PopoverContent align="start" aria-label={label} className="w-72">
				<PopoverHeader title={label} />
				<div className="flex flex-col items-start gap-2">
					<SwitchField
						label="Add to prompt"
						checked={included}
						onCheckedChange={() => toggle(name)}
					/>
					<p className="max-h-60 w-full overflow-y-auto text-label wrap-break-word whitespace-pre-wrap text-muted-foreground">
						{text}
					</p>
					<Button
						type="button"
						variant="link"
						size="inline"
						onClick={() => editAsset(asset)}
					>
						Edit {label.toLowerCase()}
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
}

export function PromptAdditionChips({
	additions,
	toggle,
}: PromptAdditionsState) {
	if (additions.length === 0) return null;
	return (
		<div
			contentEditable={false}
			className="mt-1.5 flex flex-wrap gap-1 select-none"
		>
			{additions.map((addition) => (
				<AdditionChip key={addition.name} addition={addition} toggle={toggle} />
			))}
		</div>
	);
}
