"use client";

import partition from "lodash/partition";
import type { ComponentType } from "react";
import { elementSchema } from "@/lib/canvas/element-connector";
import type { GeneratableElement } from "@/lib/canvas/types";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
import { CONTINUITY_ATTR } from "@/lib/connectors/video/start-frame";
import { AttributeBadge } from "../elements/attribute-badge";
import type { LaidOutTarget } from "../elements/attributes/attribute-target";
import { ReferenceImagesEditor } from "../elements/attributes/reference-images-popover";
import { DraftStartFrame } from "../elements/attributes/start-frame-picker";
import { PanelField, PanelSection } from "../panel/panel-card";

type EditKind = NonNullable<AttributeDef["edit"]>["kind"];

/** Pictures need the room a popover gave them, so they lie flat under their label. */
const LAID_FLAT: Partial<Record<EditKind, ComponentType<LaidOutTarget>>> = {
	images: ReferenceImagesEditor,
	frame: DraftStartFrame,
};

const laidFlat = (def: AttributeDef) => def.edit && LAID_FLAT[def.edit.kind];

/** The pictures the generation starts from, each under its label. */
export function DraftPictures({ element }: { element: GeneratableElement }) {
	return elementSchema(element).generationSettingsDefs.map((def) => {
		const Flat = laidFlat(def);
		return (
			Flat && (
				<Flat
					key={def.key}
					element={element}
					attrKey={def.key}
					label={def.label}
					Section={PanelSection}
				/>
			)
		);
	});
}

/** A slider or text doesn't say what it sets, so its label stands beside it. */
const isLabelled = (def: AttributeDef) =>
	def.edit?.kind === "range" || def.edit?.kind === "text";

/** Every other setting; layout and continuity belong to a scene. */
export function DraftSettings({ element }: { element: GeneratableElement }) {
	const [labelled, chips] = partition(
		elementSchema(element).generationSettingsDefs.filter(
			(def) => !laidFlat(def) && def.key !== CONTINUITY_ATTR,
		),
		isLabelled,
	);
	return (
		<>
			{chips.length > 0 && (
				<div className="flex flex-wrap gap-2">
					{chips.map((def) => (
						<AttributeBadge key={def.key} element={element} def={def} />
					))}
				</div>
			)}
			{labelled.map((def) => (
				<PanelField key={def.key} label={def.label}>
					<AttributeBadge element={element} def={def} />
				</PanelField>
			))}
		</>
	);
}
