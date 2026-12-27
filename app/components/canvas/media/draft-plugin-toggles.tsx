"use client";

import isEqual from "lodash/isEqual";
import type { ReactNode } from "react";
import { useSlateSelector, useSlateStatic } from "slate-react";
import { Button } from "@/components/ui/button";
import { ICON_SIZES } from "@/components/ui/icon-button";
import {
	Popover,
	PopoverContent,
	PopoverText,
	PopoverTrigger,
} from "@/components/ui/popover";
import { ButtonMenuTrigger } from "@/components/ui/select-menu";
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
	toggle: { label, icon: Icon, text, asset, enabled },
	onToggle,
}: {
	toggle: ShownToggle;
	onToggle: () => void;
}) {
	const { editAsset } = useAssetEditors();
	const name = `${label}: ${enabled ? "on" : "off"}`;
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
						{enabled ? label : <s>{label}</s>}
					</ButtonMenuTrigger>
				</PopoverTrigger>
			</SimpleTooltip>
			<PopoverContent align="start" className="w-72">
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

/** Reads the canvas, so call it outside the scratch editor the prompt is typed in. */
export function useDraftPluginToggles(draft: GeneratableElement): ReactNode {
	const canvas = useSlateStatic();
	const toggles = useSlateSelector(
		({ children }) =>
			pluginToggles(
				DEFAULT_CONNECTOR_REGISTRY[draft.type].plugins ?? [],
				draft,
				children,
			),
		isEqual,
	);
	if (toggles.length === 0) return null;
	return toggles.map((toggle) => (
		<TogglePopover
			key={toggle.name}
			toggle={toggle}
			onToggle={() =>
				mergeAttrs(canvas, draft.id, togglePlugin(toggle.name, draft))
			}
		/>
	));
}
