"use client";

import type { ComponentProps } from "react";
import { PlaybackSpeed } from "@/components/ui/icon";
import {
	ButtonMenuTrigger,
	SelectMenuItem,
	SelectMenuSub,
} from "@/components/ui/select-menu";
import { EFFORT_LABELS, effortFor } from "@/lib/connectors/llm/effort";
import { modelEntry } from "@/lib/connectors/models";
import type { Effort } from "@/lib/connectors/types";
import { useDefaultModels } from "@/lib/connectors/use-default-models";
import { useProject } from "@/lib/project/use-project";
import { ModelSelect, modelLabel } from "./model-select";
import { ProviderIcon } from "./provider-icon";

/** The project's text model and the effort it runs at, which is medium when the model doesn't take the project's. */
export function TextModelSelect(
	props: Pick<ComponentProps<typeof ModelSelect>, "side">,
) {
	const model = useDefaultModels().text;
	const updateModels = useProject((state) => state.updateModels);
	const setEffort = useProject((state) => state.setEffort);
	const levels = modelEntry("text", model).efforts;
	const effort = effortFor(
		levels,
		useProject((state) => state.effort),
	);
	const effortLabel = EFFORT_LABELS[effort];

	return (
		<ModelSelect
			type="text"
			value={model}
			onChange={(text) => updateModels({ text })}
			tooltip="Model"
			footer={
				<EffortMenu levels={levels} value={effort} onChange={setEffort} />
			}
			{...props}
		>
			<ButtonMenuTrigger
				icon={<ProviderIcon provider={model.provider} />}
				aria-label={`Model: ${modelLabel(model)}, ${effortLabel} effort`}
			>
				{model.model} · {effortLabel}
			</ButtonMenuTrigger>
		</ModelSelect>
	);
}

function EffortMenu({
	levels,
	value,
	onChange,
}: {
	levels: readonly Effort[];
	value: Effort;
	onChange: (effort: Effort) => void;
}) {
	return (
		<SelectMenuSub
			selected={false}
			size="chip"
			trigger={
				<>
					<PlaybackSpeed />
					<span>Effort</span>
					<span className="ml-auto text-muted-foreground">
						{EFFORT_LABELS[value]}
					</span>
				</>
			}
		>
			{levels.map((level) => (
				<SelectMenuItem
					key={level}
					selected={level === value}
					onSelect={() => onChange(level)}
					size="chip"
				>
					{EFFORT_LABELS[level]}
				</SelectMenuItem>
			))}
		</SelectMenuSub>
	);
}
