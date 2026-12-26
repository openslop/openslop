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
import { AttributeBadge, FlatAttributeBadge } from "./attribute-badge";
import { HeaderIconButton } from "./header-icon-button";

interface SettingsProps {
	element: GeneratableElement;
}

/** Every generation setting, laid flat while the header has room. */
export function GenerationSettingsBadges({ element }: SettingsProps) {
	return (
		<span className="hidden @min-[39rem]/header:contents">
			{elementSchema(element).generationSettingsDefs.map((def) => (
				<FlatAttributeBadge key={def.key} element={element} def={def} />
			))}
		</span>
	);
}

/** The generation settings folded away once the header is too narrow to lay them flat. */
export function GenerationSettingsMenu({ element }: SettingsProps) {
	return (
		<SettingsMenu
			title="Generation settings"
			note="Changing these makes the result stale until you regenerate."
			icon={SlidersHorizontal}
			element={element}
			defs={elementSchema(element).generationSettingsDefs}
			className="@min-[39rem]/header:hidden"
		/>
	);
}

export function PlaybackSettingsMenu({ element }: SettingsProps) {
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
	className,
}: SettingsProps & {
	title: string;
	note: string;
	icon: IconComponent;
	defs: AttributeDef[];
	className?: string;
}) {
	if (defs.length === 0) return null;
	return (
		<Popover>
			<PopoverTrigger asChild>
				<HeaderIconButton label={title} className={className}>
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
