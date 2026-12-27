"use client";

import isEqual from "lodash/isEqual";
import { useRef, type ReactNode } from "react";
import { ReactEditor, useSlateSelector, useSlateStatic } from "slate-react";
import { Button } from "@/components/ui/button";
import { keepFocus } from "@/components/ui/keep-focus";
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
import { useAssetEditors } from "./asset-edit-context";
import { AttributePopoverSection } from "./attributes/attribute-trigger";

function TogglePopover({
	toggle: { label, icon, offIcon, text, asset, enabled },
	onToggle,
}: {
	toggle: ShownToggle;
	onToggle: () => void;
}) {
	const { editAsset } = useAssetEditors();
	const editor = useSlateStatic();
	const focusLeft = useRef(false);
	const trigger = useRef<HTMLButtonElement>(null);
	const name = `${label}: ${enabled ? "on" : "off"}`;
	const Icon = enabled ? icon : offIcon;
	const onOpenChange = (open: boolean) => {
		if (!open) return;
		// Slate ignores focus moving to a chip inside it, so it would pull focus back from the popover.
		ReactEditor.blur(editor);
		focusLeft.current = false;
	};
	return (
		<Popover onOpenChange={onOpenChange}>
			<SimpleTooltip label={name}>
				<PopoverTrigger asChild>
					<Button
						ref={trigger}
						variant="inset"
						size="icon"
						aria-label={name}
						onMouseDown={keepFocus}
					>
						<Icon />
					</Button>
				</PopoverTrigger>
			</SimpleTooltip>
			<PopoverContent
				align="start"
				className="w-72"
				onInteractOutside={({ target }) => {
					focusLeft.current = !trigger.current?.contains(target as Node);
				}}
				onCloseAutoFocus={(event) => {
					event.preventDefault();
					if (!focusLeft.current) ReactEditor.focus(editor);
				}}
			>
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
