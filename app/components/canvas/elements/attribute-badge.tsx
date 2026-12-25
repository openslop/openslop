import { useSlateStatic } from "slate-react";
import { MediaToggle } from "@/components/ui/media-toggle";
import { NumberScrubber } from "@/components/ui/number-scrubber";
import { ButtonMenuTrigger, SelectMenu } from "@/components/ui/select-menu";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
import {
	isToggleOn,
	TOGGLE_OFF,
	TOGGLE_ON,
	type GeneratableElement,
} from "@/lib/canvas/types";
import { continuityDef } from "@/lib/connectors/video/start-frame";
import { ContinuityReferencesPopover } from "./attributes/continuity-references-popover";
import { ReferenceImagesPopover } from "./attributes/reference-images-popover";
import { StartFramePicker } from "./attributes/start-frame-picker";
import { TextAttributePopover } from "./attributes/text-attribute-popover";
import { InputAttributeField } from "./attributes/input-attribute-field";
import { RangeAttributeField } from "./attributes/range-attribute-field";
import {
	clampedNumber,
	flatAttributes,
	parseNumber,
} from "@/lib/canvas/element-attributes";

const UNSET = "—";

function formatValue(value: string, unit?: string): string {
	if (!value) return UNSET;
	return unit ? `${value}${unit}` : value;
}

const SECONDS_FIELD = "w-20 font-numeric";

export function AttributeBadge({
	element,
	def,
}: {
	element: GeneratableElement;
	def: AttributeDef;
}) {
	const editor = useSlateStatic();
	const { key: attrKey, label, unit, edit } = def;
	if (!edit) return null;

	const value = flatAttributes(element)[attrKey] ?? "";
	const summary = `${label}: ${value || UNSET}`;

	if (edit.kind === "images") {
		const target = { element, attrKey, label };
		return edit.continuity ? (
			<ContinuityReferencesPopover
				{...target}
				toggle={<AttributeBadge element={element} def={continuityDef} />}
			/>
		) : (
			<ReferenceImagesPopover {...target} />
		);
	}

	if (edit.kind === "frame") {
		return (
			<StartFramePicker element={element} attrKey={attrKey} label={label} />
		);
	}

	if (edit.kind === "text") {
		return (
			<TextAttributePopover
				element={element}
				attrKey={attrKey}
				value={value}
				label={label}
				tooltip={summary}
				placeholder={edit.placeholder}
				rows={edit.rows}
			/>
		);
	}

	if (edit.kind === "seconds") {
		return (
			// Keyed on the value so a trim dragged on the timeline replaces the draft.
			<InputAttributeField
				key={value}
				element={element}
				attrKey={attrKey}
				value={value}
				label={label}
				parse={(text) => clampedNumber(text, { min: edit.min })?.toString()}
				inputMode="decimal"
				placeholder="Auto"
				aria-label={`${label} in seconds`}
				className={SECONDS_FIELD}
			/>
		);
	}

	if (edit.kind === "range") {
		return (
			<RangeAttributeField
				element={element}
				attrKey={attrKey}
				value={value}
				label={label}
				format={(next) => formatValue(next, unit)}
				min={edit.min}
				max={edit.max}
				fallback={def.default}
			/>
		);
	}

	if (edit.kind === "count") {
		return (
			<NumberScrubber
				label={label}
				value={parseNumber(value) ?? parseNumber(def.default) ?? edit.min}
				min={edit.min}
				step={1}
				suffix={unit}
				onChange={(next) =>
					mergeAttrs(editor, element.id, { [attrKey]: String(next) })
				}
			/>
		);
	}

	const handleSelect = (next: string) => {
		mergeAttrs(editor, element.id, { [attrKey]: next });
	};

	if (edit.kind === "toggle") {
		return (
			<MediaToggle
				value={isToggleOn(value) ? TOGGLE_ON : TOGGLE_OFF}
				onChange={handleSelect}
				ariaLabel={label}
				options={[
					{ value: TOGGLE_OFF, ...edit.off },
					{ value: TOGGLE_ON, ...edit.on },
				]}
			/>
		);
	}

	return (
		<SelectMenu
			value={value}
			onChange={handleSelect}
			options={edit.value.options.map((option) => ({
				value: option,
				label: formatValue(option, unit),
			}))}
			tooltip={label}
			contentClassName="max-h-64 min-w-24"
		>
			<ButtonMenuTrigger icon={<edit.icon />} aria-label={summary}>
				{formatValue(value, unit)}
			</ButtonMenuTrigger>
		</SelectMenu>
	);
}
