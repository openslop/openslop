"use client";

import isEqual from "lodash/isEqual";
import { useRef, useState, type ReactNode } from "react";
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
	open,
	onOpenChange,
	onToggle,
}: {
	toggle: ShownToggle;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onToggle: () => void;
}) {
	const { editAsset } = useAssetEditors();
	const editor = useSlateStatic();
	const focusLeft = useRef(false);
	const trigger = useRef<HTMLButtonElement>(null);
	const name = `${label}: ${enabled ? "on" : "off"}`;
	const Icon = enabled ? icon : offIcon;
	const changeOpen = (next: boolean) => {
		// Slate ignores focus moving to a chip inside it, so it would pull focus back from the popover.
		if (next) {
			ReactEditor.blur(editor);
			focusLeft.current = false;
		}
		onOpenChange(next);
	};
	return (
		<Popover open={open} onOpenChange={changeOpen}>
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

const NONE: ShownToggle[] = [];

/** Reads the canvas, so call it outside any scratch editor the prompt is typed in; hidden, it reads nothing until a popover of its own is open. */
export function usePluginToggles(
	element: GeneratableElement,
	shown: boolean,
): { chips: ReactNode; popoverOpen: boolean } {
	const canvas = useSlateStatic();
	const [openName, setOpenName] = useState<string>();
	const visible = shown || openName !== undefined;
	const toggles = useSlateSelector(
		({ children }) =>
			visible
				? pluginToggles(
						DEFAULT_CONNECTOR_REGISTRY[element.type].plugins ?? [],
						element,
						children,
					)
				: NONE,
		isEqual,
	);
	const chips =
		toggles.length > 0 &&
		toggles.map((toggle) => (
			<TogglePopover
				key={toggle.name}
				toggle={toggle}
				open={openName === toggle.name}
				onOpenChange={(next) => setOpenName(next ? toggle.name : undefined)}
				onToggle={() =>
					mergeAttrs(canvas, element.id, togglePlugin(toggle.name, element))
				}
			/>
		));
	return { chips, popoverOpen: openName !== undefined };
}
