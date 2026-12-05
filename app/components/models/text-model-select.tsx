"use client";

import type { ComponentProps } from "react";
import { PlaybackSpeed } from "@/components/ui/icon";
import {
	ButtonMenuTrigger,
	SelectMenuItem,
	SelectMenuSub,
} from "@/components/ui/select-menu";
import { REASONING_LABELS, reasoningFor } from "@/lib/connectors/llm/reasoning";
import { modelEntry } from "@/lib/connectors/models";
import type { ReasoningLevel } from "@/lib/connectors/types";
import { useDefaultModels } from "@/lib/connectors/use-default-models";
import { useProject } from "@/lib/project/use-project";
import { ModelSelect, modelLabel } from "./model-select";
import { ProviderIcon } from "./provider-icon";

/** The project's text model and the effort it runs at, which is medium when the model doesn't take the project's. */
export function TextModelSelect(
	props: Pick<ComponentProps<typeof ModelSelect>, "side" | "tooltip">,
) {
	const model = useDefaultModels().llm;
	const updateModels = useProject((state) => state.updateModels);
	const reasoning = useProject((state) => state.reasoning);
	const setReasoning = useProject((state) => state.setReasoning);
	const levels = modelEntry("llm", model).reasoningLevels;
	const effort = reasoningFor(levels, reasoning);
	const effortLabel = REASONING_LABELS[effort];

	return (
		<ModelSelect
			type="llm"
			value={model}
			onChange={(llm) => updateModels({ llm })}
			footer={
				<EffortMenu levels={levels} value={effort} onChange={setReasoning} />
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
	levels: readonly ReasoningLevel[];
	value: ReasoningLevel;
	onChange: (reasoning: ReasoningLevel) => void;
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
						{REASONING_LABELS[value]}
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
					{REASONING_LABELS[level]}
				</SelectMenuItem>
			))}
		</SelectMenuSub>
	);
}
