"use client";

import {
	FilmSlate,
	Hourglass,
	Tag,
	Template,
	Translate,
	type IconComponent,
} from "@/components/ui/icon";
import { MediaToggle } from "@/components/ui/media-toggle";
import { SelectMenuTrigger } from "@/components/ui/select-menu";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { useProject } from "@/lib/project/use-project";
import { languageLabel } from "@/lib/project/language";
import { videoFormatLabel } from "@/lib/project/video-format";
import { videoLengthLabel } from "@/lib/project/video-length";
import { getTemplateById } from "@/lib/templates/templates";
import { UsdAmount } from "@/app/components/usd-amount";
import { Badge } from "@/components/ui/badge";
import { useProjectId } from "@/lib/project/project-provider";
import { useProjectCostUsd } from "@/lib/project/project-cost";
import { PanelCard, PanelField } from "./panel-card";

const ASK_SLOPPY = "Ask Sloppy to change this";

function ReadOnlySetting({
	label,
	Icon,
	value,
	tooltip,
}: {
	label: string;
	Icon: IconComponent;
	value: string;
	tooltip: string;
}) {
	return (
		<PanelField label={label}>
			<SimpleTooltip label={tooltip}>
				<SelectMenuTrigger aria-label={`${label}: ${value}`} aria-disabled>
					<Icon size={12} />
					{value}
				</SelectMenuTrigger>
			</SimpleTooltip>
		</PanelField>
	);
}

function YoloField() {
	const yoloMode = useProject((state) => state.yoloMode);
	const setYoloMode = useProject((state) => state.setYoloMode);
	return (
		<PanelField
			label="YOLO mode"
			info="Sloppy or your own agent generates without asking you first"
		>
			<MediaToggle
				value={yoloMode ? "on" : "off"}
				onChange={(value) => setYoloMode(value === "on")}
				options={[
					{ value: "on", label: "YOLO mode on", text: "On" },
					{ value: "off", label: "YOLO mode off", text: "Off" },
				]}
			/>
		</PanelField>
	);
}

export function ProjectPanel() {
	const usd = useProjectCostUsd(useProjectId());
	const { language, length, format, template } = useProject(
		(state) => state.scriptSettings,
	);

	return (
		<PanelCard title="Project">
			<ReadOnlySetting
				label="Language"
				Icon={Translate}
				value={languageLabel(language)}
				tooltip={ASK_SLOPPY}
			/>
			<ReadOnlySetting
				label="Length"
				Icon={Hourglass}
				value={videoLengthLabel(length)}
				tooltip={ASK_SLOPPY}
			/>
			<ReadOnlySetting
				label="Format"
				Icon={FilmSlate}
				value={videoFormatLabel(format)}
				tooltip={ASK_SLOPPY}
			/>
			<ReadOnlySetting
				label="Template"
				Icon={Template}
				value={getTemplateById(template)?.name ?? "None"}
				tooltip="Set when the project was created"
			/>
			<YoloField />
			<PanelField label="Cost">
				<Badge variant="subtle" size="xsLabel">
					<Tag />
					<UsdAmount usd={usd} />
				</Badge>
			</PanelField>
		</PanelCard>
	);
}
