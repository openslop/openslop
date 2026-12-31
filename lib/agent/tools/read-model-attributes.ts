import compact from "lodash/compact";
import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Eye } from "@/components/ui/icon";
import { ContentTypeSchema } from "@/lib/canvas/types";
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

function allowedValues(def: AttributeDef): string {
	if (def.edit?.kind === "range") return `${def.edit.min} to ${def.edit.max}`;
	if (def.edit?.kind === "images" && def.edit.max === 0)
		return "takes no images";
	if (def.edit?.kind === "images")
		return `up to ${def.edit.max} images, counting the characters' pictures, any start frame and any continuity frames`;
	return disjunction(optionsOf(def)) || "as text";
}

export const readModelAttributes = defineTool({
	description: dedent`
	  Read the values a model allows for the attributes that depend on it, like duration, and the skills for prompting it on its provider, if there are any.
	  Read it before setting one of those attributes, switching an element's model, or writing for the model.
	`,
	input: modelRefSchema
		.extend({ type: ContentTypeSchema })
		.refine(({ type, ...model }) => hasModel(type, model), {
			error: "Not a model of that type. Pick a pair from list_models.",
		}),
	output: z.string(),
	icon: Eye,
	label: ({ model }) => `Reading ${model ?? "model"} options`,
	execute: async ({ type, ...model }) => {
		const defs = attributeSchemaFor(type, model).modelDefs;
		const values = defs.map((def) => `${def.key} ${allowedValues(def)}`);
		const attributes =
			defs.length === 0
				? "This model has no attributes of its own."
				: `- <${type}> with model="${model.model}": ${values.join(", ")}.`;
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
