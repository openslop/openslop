"use client";

import isEqual from "lodash/isEqual";
import type { ReactNode } from "react";
import { useSlateSelector, useSlateStatic } from "slate-react";
import { Button } from "@/components/ui/button";
import { ICON_SIZES } from "@/components/ui/icon-button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { ButtonMenuTrigger } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import type { GeneratableElement } from "@/lib/canvas/types";
import {
	promptAdditions,
	toggleExcluded,
	type ShownAddition,
} from "@/lib/connectors/prompt-additions";
import { DEFAULT_CONNECTOR_REGISTRY } from "@/lib/connectors/registry";
import { useAssetEditors } from "../elements/asset-edit-context";
import { AttributePopoverSection } from "../elements/attributes/attribute-trigger";

function AdditionPopover({
	addition: { label, icon: Icon, text, asset, included },
	onToggle,
}: {
	addition: ShownAddition;
	onToggle: () => void;
}) {
	const { editAsset } = useAssetEditors();
	const name = `${label}: ${included ? "added to the prompt" : "left out of the prompt"}`;
	return (
		<Popover>
			<SimpleTooltip label={name}>
				<PopoverTrigger asChild>
					<ButtonMenuTrigger
						variant="inset"
						size="xs"
						icon={<Icon size={ICON_SIZES.sm} />}
						aria-label={name}
					>
						{included ? label : <s>{label}</s>}
					</ButtonMenuTrigger>
				</PopoverTrigger>
			</SimpleTooltip>
			<PopoverContent align="start" className="w-72">
				<AttributePopoverSection
					title={label}
					action={
						<Switch
							aria-label="Add to prompt"
							checked={included}
							onCheckedChange={onToggle}
						/>
					}
				>
					<p className="max-h-60 overflow-y-auto text-label wrap-break-word whitespace-pre-wrap text-muted-foreground">
						{text}
					</p>
					<Button
						variant="link"
						size="inline"
						onClick={() => editAsset(asset)}
						className="self-start"
					>
						Edit {label.toLowerCase()}
					</Button>
				</AttributePopoverSection>
			</PopoverContent>
		</Popover>
	);
}

/** Reads the canvas, so call it outside the scratch editor the prompt is typed in. */
export function useDraftPromptAdditions(draft: GeneratableElement): ReactNode {
	const canvas = useSlateStatic();
	const additions = useSlateSelector(
		({ children }) =>
			promptAdditions(
				DEFAULT_CONNECTOR_REGISTRY[draft.type].plugins ?? [],
				draft,
				children,
			),
		isEqual,
	);
	if (additions.length === 0) return null;
	return additions.map((addition) => (
		<AdditionPopover
			key={addition.name}
			addition={addition}
			onToggle={() =>
				mergeAttrs(canvas, draft.id, toggleExcluded(addition.name, draft))
			}
		/>
	));
}
