import compact from "lodash/compact";
import mapValues from "lodash/mapValues";
import { z } from "zod";
import { attributeSchemaFor } from "@/lib/canvas/element-connector";
import {
	AssetTypeSchema,
	connectorOf,
	ContentTypeSchema,
	ElementTypeSchema,
	type ElementType,
} from "@/lib/canvas/types";
import {
	optionsOf,
	type AttributeDef,
} from "@/lib/connectors/attributes/schema";
import { listModels } from "@/lib/connectors/models";

const ELEMENT_TEXT = `The element's content: the spoken line for speech; the prompt for every other content type; the appearance for asset_avatar, asset_location and asset_prop, and the style for asset_style. asset_voice and asset_references have none, so omit it.`;

const MODEL_VALUE =
	"Depends on the element's model: read_model_attributes lists its values.";

/** A model's own options are checked on apply, against the element's model. */
function valueOf(def: AttributeDef): z.ZodType<string> {
	const optionsDependOnModel = def.perModel && optionsOf(def).length > 0;
	if (optionsDependOnModel) return z.string();
	return def.edit?.value ?? z.string();
}

function attributeValue(def: AttributeDef) {
	const value = valueOf(def);
	const notes = compact([
		value.description,
		def.unit && `Unit: ${def.unit}.`,
		def.perModel && MODEL_VALUE,
	]);
	return value.describe(notes.join(" "));
}

const shapeOf = (defs: readonly AttributeDef[]) =>
	Object.fromEntries(defs.map((def) => [def.key, attributeValue(def)]));

/** Every attribute a type can carry, whichever model it is on. */
function defsOf(type: ElementType): readonly AttributeDef[] {
	const connector = connectorOf(type);
	if (!connector) return attributeSchemaFor(type).defs;
	return listModels(connector).flatMap(
		({ provider, model }) => attributeSchemaFor(type, { provider, model }).defs,
	);
}

// A generated key infers as possibly undefined, which parsed JSON never holds.
const attrsFor = (type: ElementType) =>
	z.strictObject(shapeOf(defsOf(type))).partial() as z.ZodType<
		Record<string, string>
	>;

const everyAttribute = shapeOf(ElementTypeSchema.options.flatMap(defsOf));

const attrEdits = z
	.strictObject(mapValues(everyAttribute, (value) => value.nullable()))
	.partial();

const text = z.string().optional().describe(ELEMENT_TEXT);

const elementOf = <Type extends ElementType>(type: Type) =>
	z.object({ type: z.literal(type), attrs: attrsFor(type).optional(), text });

// discriminatedUnion takes a non-empty tuple, which .map never infers.
const oneOfType = <Option extends ReturnType<typeof elementOf>>([
	first,
	...rest
]: Option[]) => z.discriminatedUnion("type", [first, ...rest]);

const newElement = oneOfType(ContentTypeSchema.options.map(elementOf));

const placement = {
	anchor_id: z.string().optional(),
	position: z
		.enum(["before", "after"])
		.optional()
		.describe("Which side of the anchor; after when omitted."),
};

const insertOp = z.object({
	op: z.literal("insert"),
	...placement,
	elements: z
		.array(newElement)
		.min(1)
		.describe("The new elements, in the order they appear."),
});

const assetOp = oneOfType(
	AssetTypeSchema.options.map((type) =>
		elementOf(type).extend({ op: z.literal("asset") }),
	),
);

const removeOp = z.object({
	op: z.literal("remove"),
	id: z.string(),
});

const moveOp = z.object({
	op: z.literal("move"),
	id: z.string(),
	...placement,
});

const setOp = z.object({
	op: z.literal("set"),
	id: z.string(),
	attrs: attrEdits.optional().nullable(),
	text,
});

export const refineOpSchema = z.discriminatedUnion("op", [
	insertOp,
	assetOp,
	removeOp,
	moveOp,
	setOp,
]);

export type RefineOp = z.infer<typeof refineOpSchema>;
