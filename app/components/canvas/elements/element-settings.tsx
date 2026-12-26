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
import { AttributeBadge } from "./attribute-badge";
import { HeaderIconButton } from "./header-icon-button";

interface SettingsProps {
	element: GeneratableElement;
}

/** A setting still at its default, like a start frame of none, waits in the menu. */
const laidFlat = (element: GeneratableElement) => (def: AttributeDef) =>
	def.onHeader &&
	(def.default === undefined ||
		(element.generationAttributes?.[def.key] ?? def.default) !== def.default);

/** The generation settings changed often, laid flat while the header has room. */
export function GenerationSettingsBadges({ element }: SettingsProps) {
	const defs = elementSchema(element).generationSettingsDefs.filter(
		laidFlat(element),
	);
	return (
		<span className="hidden @3xl/header:contents">
			{defs.map((def) => (
				<AttributeBadge key={def.key} element={element} def={def} />
			))}
		</span>
	);
}

/** Every generation setting while the header is narrow, the rest once its badges are laid flat. */
export function GenerationSettingsMenu({ element }: SettingsProps) {
	const defs = elementSchema(element).generationSettingsDefs;
	const flat = laidFlat(element);
	const menu = {
		title: "Generation settings",
		note: "Changing these makes the result stale until you regenerate.",
		icon: SlidersHorizontal,
		element,
	};
	return (
		<>
			<SettingsMenu {...menu} defs={defs} className="@3xl/header:hidden" />
			<SettingsMenu
				{...menu}
				defs={defs.filter((def) => !flat(def))}
				className="hidden @3xl/header:inline-flex"
			/>
		</>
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
