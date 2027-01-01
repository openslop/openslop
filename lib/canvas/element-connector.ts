import { resolveAttributeSchema } from "@/lib/connectors/attributes/by-type";
import { nameDef } from "@/lib/connectors/attributes/common";
import { imagesEdit } from "@/lib/connectors/attributes/reference-images";
import { AttributeSchema } from "@/lib/connectors/attributes/schema";
import { resolveModel } from "@/lib/connectors/models";
import { enabledPlugins } from "@/lib/connectors/plugin-toggles";
import type { ConnectorRegistry } from "@/lib/connectors/registry";
import { VOICE_ATTRIBUTES } from "@/lib/connectors/voice/attributes";
import type {
	AssetConnectorType,
	ConnectorConfig,
	ConnectorPlugin,
	ModelRef,
} from "@/lib/connectors/types";
import { REFERENCE_URLS_ATTR } from "./assets";
import { flatAttributes, isLayoutAttribute } from "./element-attributes";
import {
	connectorOf,
	type ElementType,
	type ProjectAssetType,
	type GeneratableElement,
	type CanvasElement,
} from "./types";

type ElementConnector = {
	type: AssetConnectorType;
	model: ModelRef;
	config: ConnectorConfig & { plugins: ConnectorPlugin[] };
};

/** The connector, model and enabled plugins an element generates with. */
export function resolveElementConnector(
	element: GeneratableElement,
	registry: ConnectorRegistry,
	canvas: CanvasElement[],
): ElementConnector {
	const type = connectorOf(element.type);
	const { plugins = [], ...rest } = registry[element.type];
	const config = { ...rest, plugins: enabledPlugins(plugins, element) };
	const supplier = config.plugins.find((plugin) => plugin.model);
	return {
		type,
		model: resolveModel(
			type,
			supplier?.model?.(element, canvas),
			element.generationAttributes,
		),
		config,
	};
}

type SchemaFor = (attributes: Record<string, string>) => AttributeSchema;

const imageAssetSchema: SchemaFor = (attributes) =>
	AttributeSchema.from([
		nameDef,
		...attributeSchemaFor("image", attributes).defs.filter(
			(def) => !isLayoutAttribute(def.key),
		),
	]);

/** A project asset's attributes are its own; content and drafts take their connector's. */
const OWN_ATTRIBUTES: Partial<Record<ElementType, SchemaFor>> = {
	asset_avatar: imageAssetSchema,
	asset_location: imageAssetSchema,
	asset_prop: imageAssetSchema,
	asset_voice: () => VOICE_ATTRIBUTES,
	asset_style: () => AttributeSchema.from([]),
	asset_references: () =>
		AttributeSchema.from([
			{
				key: REFERENCE_URLS_ATTR,
				label: "References",
				edit: imagesEdit,
				hidden: true,
			},
		]),
} satisfies Record<ProjectAssetType, SchemaFor>;

export function attributeSchemaFor(
	type: ElementType,
	attributes: Record<string, string> = {},
): AttributeSchema {
	const own = OWN_ATTRIBUTES[type];
	if (own) return own(attributes);
	const connector = connectorOf(type);
	if (!connector) throw new Error(`"${type}" has no attributes`);
	return resolveAttributeSchema(connector, resolveModel(connector, attributes));
}

export const elementSchema = (element: CanvasElement): AttributeSchema =>
	attributeSchemaFor(element.type, flatAttributes(element));

export const elementOffers = (element: CanvasElement, key: string): boolean =>
	elementSchema(element).keys.includes(key);
