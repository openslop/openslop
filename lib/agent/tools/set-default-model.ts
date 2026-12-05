import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { InsertElement } from "@/components/ui/icon";
import { groupFor, groupModels } from "@/lib/connectors/model-groups";
import { hasModel, modelRefSchema } from "@/lib/connectors/models";
import { CONNECTOR_TYPES } from "@/lib/connectors/types";
import { defineTool } from "./define-tool";

export const setDefaultModel = defineTool({
	description: dedent`
	  Set the model new elements of a type get. Pick a pair from list_models. Elements
	  already on the canvas keep theirs; change those with edit_script.
	`,
	input: modelRefSchema
		.extend({ type: z.enum(CONNECTOR_TYPES) })
		.refine(({ type, ...model }) => hasModel(type, model), {
			error: "Not a model of that type. Pick a pair from list_models.",
		}),
	output: z.string(),
	icon: InsertElement,
	label: ({ model }) =>
		model ? `Setting ${model} as default` : "Setting default model",
	execute: async ({ type, ...model }, ctx) => {
		if (!ctx.isConnected(model.provider))
			throw new Error(
				`${model.provider} isn't connected. Pick a pair from list_models.`,
			);
		const { label, types } = groupFor(type);
		ctx.updateModels(groupModels(types, model));
		return `New ${label.toLowerCase()} elements now get ${model.model} from ${model.provider}.`;
	},
	changesInputs: true,
});
