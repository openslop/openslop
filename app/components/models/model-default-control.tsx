"use client";

import {
	defaultModelFor,
	hasModel,
	modelSourceFor,
	type ConnectorModels,
	type DefaultScope,
	type ModelDefaults,
} from "@/lib/connectors/models";
import { groupModels } from "@/lib/connectors/model-groups";
import type { ConnectorType } from "@/lib/connectors/types";
import { ModelPanelTrigger, ModelSelect } from "./model-select";
import { MODEL_PROVENANCE } from "./provenance";

export function ModelDefaultControl({
	types,
	scope,
	chain,
	onChange,
	label,
}: {
	/** Every type this control sets; the first decides what it shows. */
	types: ConnectorType[];
	scope: DefaultScope;
	chain: ModelDefaults;
	onChange: (models: ConnectorModels) => void;
	label: string;
}) {
	const [type] = types;
	const model = defaultModelFor(type, chain);
	const pinnedHere = hasModel(type, chain[scope]?.[type]);

	return (
		<ModelSelect
			type={type}
			value={model}
			tooltip={
				pinnedHere
					? undefined
					: MODEL_PROVENANCE[modelSourceFor(type, model, chain)]
			}
			onChange={(picked) => onChange(groupModels(types, picked))}
		>
			<ModelPanelTrigger
				model={model}
				label={`${label} model`}
				inherited={!pinnedHere}
			/>
		</ModelSelect>
	);
}
