"use client";

import isEqual from "lodash/isEqual";
import type { ReactNode } from "react";
import { ReactEditor, useSlateSelector, useSlateStatic } from "slate-react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverText,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import type { GeneratableElement } from "@/lib/canvas/types";
import {
	pluginToggles,
	togglePlugin,
	type ShownToggle,
} from "@/lib/connectors/plugin-toggles";
import { DEFAULT_CONNECTOR_REGISTRY } from "@/lib/connectors/registry";
import { useAssetEditors } from "../elements/asset-edit-context";
import { AttributePopoverSection } from "../elements/attributes/attribute-trigger";

function TogglePopover({
	toggle: { label, icon, offIcon, text, asset, enabled },
	onToggle,
}: {
	toggle: ShownToggle;
	onToggle: () => void;
}) {
	const { editAsset } = useAssetEditors();
	const editor = useSlateStatic();
	const name = `${label}: ${enabled ? "on" : "off"}`;
	const Icon = enabled ? icon : offIcon;
	return (
		// Slate ignores focus moving to a button inside it, so it would pull focus back from the popover.
		<Popover onOpenChange={(open) => open && ReactEditor.blur(editor)}>
			<SimpleTooltip label={name}>
				<PopoverTrigger asChild>
					<Button variant="inset" size="icon" aria-label={name}>
						<Icon />
					</Button>
				</PopoverTrigger>
			</SimpleTooltip>
			<PopoverContent align="start" aria-label={label} className="w-72">
				<AttributePopoverSection
					title={label}
					action={
						<Switch
							aria-label={`Use ${label.toLowerCase()}`}
							checked={enabled}
							onCheckedChange={onToggle}
						/>
					}
				>
					<PopoverText>{text}</PopoverText>
					<Button variant="link" size="inline" onClick={() => editAsset(asset)}>
						Edit {label.toLowerCase()}
					</Button>
				</AttributePopoverSection>
			</PopoverContent>
		</Popover>
	);
}

/** Reads the canvas, so call it outside any scratch editor the prompt is typed in. */
export function usePluginToggles(element: GeneratableElement): ReactNode {
	const canvas = useSlateStatic();
	const toggles = useSlateSelector(
		({ children }) =>
			pluginToggles(
				DEFAULT_CONNECTOR_REGISTRY[element.type].plugins ?? [],
				element,
				children,
			),
		isEqual,
	);
	return (
		toggles.length > 0 &&
		toggles.map((toggle) => (
			<TogglePopover
				key={toggle.name}
				toggle={toggle}
				onToggle={() =>
					mergeAttrs(canvas, element.id, togglePlugin(toggle.name, element))
				}
			/>
		))
	);
}
