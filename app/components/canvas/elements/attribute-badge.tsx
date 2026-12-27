import truncate from "lodash/truncate";
import type { ComponentProps } from "react";
import { useSlateStatic } from "slate-react";
import { MediaToggle } from "@/components/ui/media-toggle";
import { NumberScrubber } from "@/components/ui/number-scrubber";
import { ICON_SIZES } from "@/components/ui/icon-button";
import {
	ButtonMenuTrigger,
	InlineMenuTrigger,
	SelectMenu,
} from "@/components/ui/select-menu";
import { InlineSwitch } from "@/components/ui/switch";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
import {
	isToggleOn,
	TOGGLE_OFF,
	TOGGLE_ON,
	type GeneratableElement,
} from "@/lib/canvas/types";
import { ContinuityReferencesPopover } from "./attributes/continuity-references-popover";
import { ReferenceImagesPopover } from "./attributes/reference-images-popover";
import { StartFramePicker } from "./attributes/start-frame-picker";
import { summaryOf, UNSET } from "./attributes/attribute-trigger";
import { TextAttributePopover } from "./attributes/text-attribute-popover";
import { InputAttributeField } from "./attributes/input-attribute-field";
import { RangeAttributeField } from "./attributes/range-attribute-field";
import {
	clampedNumber,
	flatAttributes,
	parseNumber,
} from "@/lib/canvas/element-attributes";

function formatValue(value: string, unit?: string): string {
	if (!value) return UNSET;
	return unit ? `${value}${unit}` : value;
}

function useSetAttribute(element: GeneratableElement, key: string) {
	const editor = useSlateStatic();
	return (value: string) => mergeAttrs(editor, element.id, { [key]: value });
}

const SECONDS_FIELD = "w-20 font-numeric";

export function AttributeBadge({
	element,
	def,
}: {
	element: GeneratableElement;
	def: AttributeDef;
}) {
	const setValue = useSetAttribute(element, def.key);
	const { key: attrKey, label, unit, edit } = def;
	if (!edit) return null;

	const value = flatAttributes(element)[attrKey] ?? "";
	const summary = summaryOf(label, value);

	if (edit.kind === "images") {
		const target = { element, attrKey, label };
		return edit.continuity ? (
			<ContinuityReferencesPopover {...target} />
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
				tooltip={summaryOf(label, truncate(value))}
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
		return <ScrubbedAttribute element={element} def={def} min={edit.min} />;
	}

	if (edit.kind === "toggle") {
		return (
			<MediaToggle
				value={isToggleOn(value) ? TOGGLE_ON : TOGGLE_OFF}
				onChange={setValue}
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
	const setValue = useSetAttribute(element, def.key);
	return (
		<SelectMenu
			value={flatAttributes(element)[def.key] ?? ""}
			onChange={setValue}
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

/** A setting laid flat among the header's quiet controls. */
export function FlatAttribute({
	element,
	def,
}: {
	element: GeneratableElement;
	def: AttributeDef;
}) {
	const setValue = useSetAttribute(element, def.key);
	const { edit } = def;
	if (!edit) return null;
	const value = flatAttributes(element)[def.key] ?? "";

	if (edit.kind === "range")
		return (
			<ScrubbedAttribute
				element={element}
				def={def}
				min={edit.min}
				max={edit.max}
				icon={edit.icon}
				look="inline"
			/>
		);

	if (edit.kind === "toggle") {
		const on = isToggleOn(value);
		return (
			<InlineSwitch
				icon={edit.on.icon}
				tooltip={summaryOf(def.label, (on ? edit.on : edit.off).label)}
				aria-label={def.label}
				checked={on}
				onCheckedChange={(next) => setValue(next ? TOGGLE_ON : TOGGLE_OFF)}
			/>
		);
	}

	if (edit.kind === "enum")
		return (
			<EnumMenu element={element} def={def} options={edit.value.options}>
				<InlineMenuTrigger aria-label={summaryOf(def.label, value)}>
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
	min,
	...field
}: Pick<ComponentProps<typeof NumberScrubber>, "max" | "icon" | "look"> & {
	element: GeneratableElement;
	def: AttributeDef;
	min: number;
}) {
	const setValue = useSetAttribute(element, def.key);
	const value = flatAttributes(element)[def.key];
	return (
		<NumberScrubber
			{...field}
			label={def.label}
			value={parseNumber(value) ?? parseNumber(def.default) ?? min}
			min={min}
			step={1}
			suffix={def.unit}
			onCommit={(next) => setValue(String(next))}
		/>
	);
}
