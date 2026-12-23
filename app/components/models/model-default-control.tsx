"use client";

import {
	defaultModelFor,
	hasModel,
	modelSourceFor,
	type ConnectorModels,
	type DefaultScope,
	type ModelDefaults,
} from "@/lib/connectors/models";
import type { ConnectorType } from "@/lib/connectors/types";
import { ModelPanelTrigger, ModelSelect } from "./model-select";
import { MODEL_PROVENANCE } from "./provenance";

export function ModelDefaultControl({
	type,
	scope,
	chain,
	onChange,
	label,
}: {
	type: ConnectorType;
	scope: DefaultScope;
	chain: ModelDefaults;
	onChange: (models: ConnectorModels) => void;
	label: string;
}) {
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
			onChange={(picked) => onChange({ [type]: picked })}
		>
			<ModelPanelTrigger
				model={model}
				label={`${label} model`}
				inherited={!pinnedHere}
			/>
		</ModelSelect>
	);
}
