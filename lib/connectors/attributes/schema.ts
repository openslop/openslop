import pickBy from "lodash/pickBy";
import type { z } from "zod";
import type { IconComponent } from "@/components/ui/icon";
import { isLayoutAttribute } from "@/lib/canvas/element-attributes";
import type { toggleValue } from "./common";

/** One face of a toggle: what it shows and says while in that state. */
type ToggleFace = { icon: IconComponent; label: string };

type AttributeEdit =
	/** One of a few values, picked from a menu its icon marks where the label is left out. */
	| {
			kind: "enum";
			value: z.ZodEnum<Record<string, string>>;
			icon: IconComponent;
	  }
	/** A whole number from `min` to `max`; `value` holds every one of them. */
	| {
			kind: "range";
			value: z.ZodEnum<Record<string, string>>;
			min: number;
			max: number;
			icon: IconComponent;
	  }
	/** A boolean stored as "true" or "false", switched between two iconed faces. */
	| {
			kind: "toggle";
			value: typeof toggleValue;
			on: ToggleFace;
			off: ToggleFace;
	  }
	| { kind: "text"; value?: undefined; placeholder?: string; rows?: number }
	/** A count of seconds typed in, at least `min`. Empty leaves it unset. */
	| { kind: "seconds"; value: z.ZodType<string>; min: number }
	/** A whole number, at least `min` and with no ceiling, typed in or scrubbed. */
	| { kind: "count"; value: z.ZodType<string>; min: number }
	/** Image URLs as tiles; `continuity` adds the previous visual's pictures and their link toggle. */
	| { kind: "images"; value: z.ZodType<string>; continuity?: true }
	/** One picture to open on: the visual before, or an image URL. */
	| { kind: "frame"; value: z.ZodType<string> };

export interface AttributeDef {
	key: string;
	label: string;
	/** Unit suffix appended to the displayed value (e.g. `"s"` for seconds). */
	unit?: string;
	/** What sets it. Left out, nothing on screen does. */
	edit?: AttributeEdit;
	/** Value seeded into the element's attributes when it is created. */
	default?: string;
	/** Kept out of the settings menus, for an attribute set from elsewhere. */
	hidden?: boolean;
	/** Offered only while a visual comes before the element, as it reads that visual. */
	needsPreviousVisual?: boolean;
	/** Holds for this provider and model alone. */
	perModel?: boolean;
}

/** The values a menu, slider or toggle offers; none for a free-form attribute. */
export const optionsOf = ({ edit }: AttributeDef): readonly string[] =>
	edit?.kind === "enum" || edit?.kind === "range" || edit?.kind === "toggle"
		? edit.value.options
		: [];

/** An ordered, immutable set of attribute definitions for a connector type/model. */
export class AttributeSchema {
	private constructor(readonly defs: readonly AttributeDef[]) {}

	static from(defs: readonly AttributeDef[]): AttributeSchema {
		return new AttributeSchema(defs);
	}

	get keys(): string[] {
		return this.defs.map((def) => def.key);
	}

	get settingsDefs(): AttributeDef[] {
		return this.defs.filter((def) => def.edit && !def.hidden);
	}

	get generationSettingsDefs(): AttributeDef[] {
		return this.settingsDefs.filter((def) => !isLayoutAttribute(def.key));
	}

	get layoutSettingsDefs(): AttributeDef[] {
		return this.settingsDefs.filter((def) => isLayoutAttribute(def.key));
	}

	get baseDefs(): AttributeDef[] {
		return this.defs.filter((def) => !def.perModel);
	}

	get modelDefs(): AttributeDef[] {
		return this.defs.filter((def) => def.perModel);
	}

	/** Whether the element can carry this value: a key outside the schema never can. */
	offers(key: string, value: string): boolean {
		const def = this.defs.find((candidate) => candidate.key === key);
		return !!def && (def.edit?.value?.safeParse(value).success ?? true);
	}

	/** The offered attributes over the defaults: pasted OSML and saved projects can hold anything. */
	resolve(attrs: Record<string, string>): Record<string, string> {
		return {
			...this.defaultAttributes,
			...pickBy(attrs, (value, key) => this.offers(key, value)),
		};
	}

	get defaultAttributes(): Record<string, string> {
		return Object.fromEntries(
			this.defs.flatMap((def) =>
				def.default === undefined ? [] : [[def.key, def.default]],
			),
		);
	}
}
