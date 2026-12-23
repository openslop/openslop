import compact from "lodash/compact";
import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Eye } from "@/components/ui/icon";
import { connectorOf, ContentTypeSchema } from "@/lib/canvas/types";
import { hasModel, modelRefSchema } from "@/lib/connectors/models";
import { attributeSchemaFor } from "@/lib/canvas/element-connector";
import {
	optionsOf,
	type AttributeDef,
} from "@/lib/connectors/attributes/schema";
import { disjunction } from "@/lib/format";
import { modelSkillOf } from "../skills/model-skills";
import { providerSkillOf } from "../skills/provider-skills";
import { defineTool } from "./define-tool";

const allowedValues = (def: AttributeDef): string =>
	def.edit?.kind === "range"
		? `${def.edit.min} to ${def.edit.max}`
		: disjunction(optionsOf(def));

export const readModelAttributes = defineTool({
	description: dedent`
	  Read the values a model allows for the attributes that depend on it, like duration, and the skills for prompting it on its provider, if there are any.
	  Read it before setting one of those attributes, switching an element's model, or writing for the model.
	`,
	input: modelRefSchema
		.extend({ element_type: ContentTypeSchema })
		.refine(
			({ element_type, ...model }) =>
				hasModel(connectorOf(element_type), model),
			{
				error:
					"Not a model for that element type. Pick a pair from list_models.",
			},
		),
	output: z.string(),
	icon: Eye,
	label: ({ model }) => `Reading ${model ?? "model"} options`,
	execute: async ({ element_type, ...model }) => {
		const defs = attributeSchemaFor(element_type, model).modelDefs;
		const values = defs.map((def) => `${def.key} ${allowedValues(def)}`);
		const attributes =
			defs.length === 0
				? "This model has no attributes of its own."
				: `- <${element_type}> with model="${model.model}": ${values.join(", ")}.`;
		const modelSkill = modelSkillOf(model.model);
		const providerSkill = providerSkillOf(model.provider);
		return compact([
			attributes,
			modelSkill && `# Skill for ${model.model}\n\n${modelSkill}`,
			providerSkill &&
				`# Skill for provider ${model.provider}\n\n${providerSkill}`,
		]).join("\n\n");
	},
});
