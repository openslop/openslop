"use client";

import type { ReactNode } from "react";
import {
	FilmSlate,
	Hourglass,
	Template,
	Translate,
	type IconComponent,
} from "@/components/ui/icon";
import { SelectMenuTrigger } from "@/components/ui/select-menu";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { useProject } from "@/lib/project/use-project";
import { languageLabel } from "@/lib/project/language";
import { videoFormatLabel } from "@/lib/project/video-format";
import { videoLengthLabel } from "@/lib/project/video-length";
import { getTemplateById } from "@/lib/templates/templates";
import { ProjectCostBadge } from "@/app/components/project-cost-badge";
import { PanelCard, PanelField } from "./panel-card";

const ASK_SLOPPY = "Ask Sloppy to change this";

/** A script setting, shown read-only as the dropdown it was picked from. */
function ReadOnlySetting({
	label,
	Icon,
	value,
	hint,
}: {
	label: string;
	Icon: IconComponent;
	value: ReactNode;
	hint: string;
}) {
	return (
		<PanelField label={label}>
			<SimpleTooltip label={hint}>
				<SelectMenuTrigger aria-label={label} aria-disabled>
					<Icon size={12} />
					{value}
				</SelectMenuTrigger>
			</SimpleTooltip>
		</PanelField>
	);
}

export function ProjectPanel() {
	const { language, length, format, template } = useProject(
		(state) => state.scriptSettings,
	);

	return (
		<PanelCard title="Project">
			<ReadOnlySetting
				label="Language"
				Icon={Translate}
				value={languageLabel(language)}
				hint={ASK_SLOPPY}
			/>
			<ReadOnlySetting
				label="Length"
				Icon={Hourglass}
				value={videoLengthLabel(length)}
				hint={ASK_SLOPPY}
			/>
			<ReadOnlySetting
				label="Format"
				Icon={FilmSlate}
				value={videoFormatLabel(format)}
				hint={ASK_SLOPPY}
			/>
			<ReadOnlySetting
				label="Template"
				Icon={Template}
				value={getTemplateById(template)?.name ?? "None"}
				hint="Set when the project was created"
			/>
			<PanelField label="Cost">
				<ProjectCostBadge size="xsLabel" />
			</PanelField>
		</PanelCard>
	);
}
