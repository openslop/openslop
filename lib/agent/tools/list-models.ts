import compact from "lodash/compact";
import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { InsertElement } from "@/components/ui/icon";
import {
	CONNECTOR_PRESENTATION,
	LISTED_CONNECTOR_TYPES,
} from "@/lib/connectors/presentation";
import {
	listModels as catalogModels,
	defaultModelFor,
	defaultSourceFor,
	type DefaultSource,
	type ModelDefaults,
} from "@/lib/connectors/models";
import type {
	ConnectorType,
	ModelEntry,
	ModelRef,
} from "@/lib/connectors/types";
import type { AgentToolContext } from "./context";
import { defineTool } from "./define-tool";

const SET_BY: Record<DefaultSource, string> = {
	project: "set on this project",
	account: "set on the user's account",
	recommended: "OpenSlop's recommendation",
};

const modelName = ({ provider, model }: ModelRef) =>
	`${model} from ${provider}`;

const modelLine = (entry: ModelRef & ModelEntry) =>
	`- ${compact([modelName(entry), entry.description]).join(". ")}`;

const defaultLine = (type: ConnectorType, defaults: ModelDefaults) =>
	`Default: ${modelName(defaultModelFor(type, defaults))}, ${SET_BY[defaultSourceFor(type, defaults)]}`;

const typeSection = (
	type: ConnectorType,
	isConnected: AgentToolContext["isConnected"],
	defaults: ModelDefaults,
) =>
	[
		`${CONNECTOR_PRESENTATION[type].label} (type ${type})`,
		defaultLine(type, defaults),
		...catalogModels(type)
			.filter(({ provider }) => isConnected(provider))
			.map(modelLine),
	].join("\n");

export const listModels = defineTool({
	description: dedent`
	  List the models the user can generate with for each kind of element, what each is best
	  at, and the current default and who set it.
	`,
	input: z.object({}),
	output: z.string(),
	icon: InsertElement,
	label: "Reading models",
	execute: async (_, ctx) => {
		const defaults = ctx.modelDefaults();
		return LISTED_CONNECTOR_TYPES.map((type) =>
			typeSection(type, ctx.isConnected, defaults),
		).join("\n\n");
	},
});
