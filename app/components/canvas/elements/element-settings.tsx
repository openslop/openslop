"use client";

import { Fragment } from "react";
import type { GeneratableElement } from "@/lib/canvas/types";
import { elementSchema } from "@/lib/canvas/element-connector";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SectionTitle } from "@/components/ui/section-title";
import {
	PlaybackSpeed,
	SlidersHorizontal,
	type IconComponent,
} from "@/components/ui/icon";
import { AttributeBadge, FlatAttribute } from "./attribute-badge";
import { useGenerationSettings } from "./attributes/use-generation-settings";
import { HeaderIconButton } from "./header-icon-button";

interface SettingsProps {
	element: GeneratableElement;
}

/** The generation settings laid flat, for a header with room. */
export function FlatGenerationSettings({ element }: SettingsProps) {
	return useGenerationSettings(element).map((def) => (
		<FlatAttribute key={def.key} element={element} def={def} />
	));
}

export function GenerationSettingsMenu({ element }: SettingsProps) {
	const defs = useGenerationSettings(element);
	return (
		<SettingsMenu
			title="Generation settings"
			note="Changing these makes the result stale until you regenerate."
			icon={SlidersHorizontal}
			element={element}
			defs={defs}
		/>
	);
}

export function LayoutSettingsMenu({ element }: SettingsProps) {
	return (
		<SettingsMenu
			title="Playback settings"
			note="Changes apply right away."
			icon={PlaybackSpeed}
			element={element}
			defs={elementSchema(element).layoutSettingsDefs}
		/>
	);
}

function SettingsMenu({
	title,
	note,
	icon: Icon,
	element,
	defs,
}: SettingsProps & {
	title: string;
	note: string;
	icon: IconComponent;
	defs: AttributeDef[];
}) {
	if (defs.length === 0) return null;
	return (
		<Popover>
			<PopoverTrigger asChild>
				<HeaderIconButton label={title}>
					<Icon />
				</HeaderIconButton>
			</PopoverTrigger>
			<PopoverContent align="start" className="w-64">
				<SectionTitle>{title}</SectionTitle>
				<p className="mb-2 text-label-xs text-muted-foreground">{note}</p>
				<div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2">
					{defs.map((def) => (
						<Fragment key={def.key}>
							<span className="text-label">{def.label}</span>
							<div className="flex justify-end">
								<AttributeBadge element={element} def={def} />
							</div>
						</Fragment>
					))}
				</div>
			</PopoverContent>
		</Popover>
	);
}
