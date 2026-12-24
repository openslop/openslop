"use client";

import { Fragment } from "react";
import type { GeneratedElement } from "@/lib/canvas/types";
import { elementSchema } from "@/lib/canvas/element-connector";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { SectionTitle } from "@/components/ui/section-title";
import {
	Layout,
	SlidersHorizontal,
	type IconComponent,
} from "@/components/ui/icon";
import { AttributeBadge } from "./attribute-badge";
import { HeaderIconButton } from "./header-icon-button";

/** What the element generates with, and how its result plays, each in its own menu. */
export function ElementSettings({ element }: { element: GeneratedElement }) {
	const { generationSettingsDefs, layoutSettingsDefs } = elementSchema(element);
	return (
		<>
			<SettingsMenu
				title="Generation settings"
				note="Changing these makes the result stale until you regenerate."
				icon={SlidersHorizontal}
				element={element}
				defs={generationSettingsDefs}
			/>
			<SettingsMenu
				title="Layout settings"
				note="Changes apply right away, with no need to regenerate."
				icon={Layout}
				element={element}
				defs={layoutSettingsDefs}
			/>
		</>
	);
}

function SettingsMenu({
	title,
	note,
	icon: Icon,
	element,
	defs,
}: {
	title: string;
	note: string;
	icon: IconComponent;
	element: GeneratedElement;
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
