import type { ComponentProps } from "react";
import { useSlateStatic } from "slate-react";
import { MediaToggle } from "@/components/ui/media-toggle";
import { NumberScrubber } from "@/components/ui/number-scrubber";
import type { IconComponent } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import {
	ButtonMenuTrigger,
	InlineMenuTrigger,
	SelectMenu,
} from "@/components/ui/select-menu";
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
import { HeaderIconButton } from "./header-icon-button";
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
			<ScrubbedAttribute
				element={element}
				def={def}
				min={edit.min}
				value={value}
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
		<EnumMenu element={element} def={def} options={edit.value.options}>
			<ButtonMenuTrigger icon={<edit.icon />} aria-label={summary}>
				{formatValue(value, unit)}
			</ButtonMenuTrigger>
		</EnumMenu>
	);
}

function EnumMenu({
	element,
	def,
	options,
	children,
}: {
	element: GeneratableElement;
	def: AttributeDef;
	options: readonly string[];
	children: React.ReactNode;
}) {
	const editor = useSlateStatic();
	return (
		<SelectMenu
			value={flatAttributes(element)[def.key] ?? ""}
			onChange={(next) => mergeAttrs(editor, element.id, { [def.key]: next })}
			options={options.map((option) => ({
				value: option,
				label: formatValue(option, def.unit),
			}))}
			tooltip={def.label}
			contentClassName="max-h-64 min-w-24"
		>
			{children}
		</SelectMenu>
	);
}

/** A setting laid flat among the header's quiet controls, a range as a value dragged sideways. */
export function FlatAttributeBadge({
	element,
	def,
}: {
	element: GeneratableElement;
	def: AttributeDef;
}) {
	const { edit } = def;
	const value = flatAttributes(element)[def.key] ?? "";
	if (edit?.kind === "range")
		return (
			<ScrubbedAttribute
				element={element}
				def={def}
				min={edit.min}
				max={edit.max}
				value={value}
				icon={edit.icon}
				look="inline"
			/>
		);
	if (edit?.kind === "toggle")
		return (
			<FlatToggle
				element={element}
				def={def}
				on={isToggleOn(value)}
				faces={edit}
			/>
		);
	if (edit?.kind === "enum")
		return (
			<EnumMenu element={element} def={def} options={edit.value.options}>
				<InlineMenuTrigger aria-label={`${def.label}: ${value || UNSET}`}>
					<edit.icon size={ICON_SIZES.sm} />
					{formatValue(value, def.unit)}
				</InlineMenuTrigger>
			</EnumMenu>
		);
	return <AttributeBadge element={element} def={def} />;
}

function ScrubbedAttribute({
	element,
	def,
	value,
	min,
	max,
	icon,
	look,
}: {
	element: GeneratableElement;
	def: AttributeDef;
	value: string;
	min: number;
	max?: number;
	icon?: IconComponent;
	look?: ComponentProps<typeof NumberScrubber>["look"];
}) {
	const editor = useSlateStatic();
	return (
		<NumberScrubber
			label={def.label}
			value={parseNumber(value) ?? parseNumber(def.default) ?? min}
			min={min}
			max={max}
			step={1}
			suffix={def.unit}
			icon={icon}
			look={look}
			onChange={(next) =>
				mergeAttrs(editor, element.id, { [def.key]: String(next) })
			}
		/>
	);
}

/** A toggle laid flat: its current face, flipped by a click. */
function FlatToggle({
	element,
	def,
	on,
	faces,
}: {
	element: GeneratableElement;
	def: AttributeDef;
	on: boolean;
	faces: Record<"on" | "off", { icon: IconComponent; label: string }>;
}) {
	const editor = useSlateStatic();
	const face = on ? faces.on : faces.off;
	return (
		<HeaderIconButton
			label={face.label}
			ariaLabel={def.label}
			aria-pressed={on}
			onClick={() =>
				mergeAttrs(editor, element.id, {
					[def.key]: on ? TOGGLE_OFF : TOGGLE_ON,
				})
			}
		>
			<face.icon />
		</HeaderIconButton>
	);
}
