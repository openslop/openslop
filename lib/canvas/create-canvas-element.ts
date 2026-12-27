import {
	connectorOf,
	ownsModel,
	type ElementOf,
	type ElementType,
} from "./types";
import { resolveModel, type ConnectorModels } from "@/lib/connectors/models";
import { splitAttributes } from "./element-attributes";
import { ZERO_WIDTH_SPACE } from "./constants";
import { attributeSchemaFor } from "./element-connector";
import { makeNodeId } from "./node-utils";

export type CreateElementOptions = {
	id?: string;
	attrs?: Record<string, string>;
	text?: string;
	/** The models a new element takes its own from, already resolved by scope. */
	defaultModels?: ConnectorModels;
};

/** `attrs` on the model a new element is created on, before its schema resolves them. */
const newElementAttributes = (
	type: ElementType,
	attrs: Record<string, string> | undefined,
	defaultModels: ConnectorModels,
): Record<string, string> => {
	const connector = connectorOf(type);
	return connector && ownsModel(type)
		? { ...attrs, ...resolveModel(connector, attrs, defaultModels[connector]) }
		: { ...attrs };
};

/** What an element given `attrs` holds: the ones it offers, over its defaults. */
export const resolveAttributes = (
	type: ElementType,
	attrs: Record<string, string> | undefined,
	defaultModels: ConnectorModels,
): Record<string, string> => {
	const given = newElementAttributes(type, attrs, defaultModels);
	return attributeSchemaFor(type, given).resolve(given);
};

export function createCanvasElement<T extends ElementType>(
	type: T,
	options: CreateElementOptions = {},
): ElementOf<T> {
	const { id = makeNodeId(), attrs, text = "", defaultModels = {} } = options;
	const attributes = resolveAttributes(type, attrs, defaultModels);
	return {
		id,
		type,
		...splitAttributes(attributes),
		children: [
			{ id: makeNodeId(), text: ZERO_WIDTH_SPACE },
			{ id: makeNodeId(), text },
		],
	};
}
