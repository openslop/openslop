"use client";

import { useId, type ReactNode, type Ref } from "react";
import { useSlateStatic } from "slate-react";
import { Input } from "@/components/ui/input";
import { SelectMenu, SelectMenuTrigger } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import type { CanvasElement } from "@/lib/canvas/types";
import type { AttributeDef } from "@/lib/connectors/attributes/schema";
import { cn } from "@/lib/utils";
import { useWriteThrough } from "@/app/components/canvas/hooks/use-write-through";
import { UNSET } from "../attributes/attribute-trigger";

export function FieldLabel({ children }: { children: ReactNode }) {
	return (
		<span className="flex text-label-xs uppercase tracking-wide text-muted-foreground">
			{children}
		</span>
	);
}

/** A field's label, with what sits beside it. */
export function FieldHeader({
	aside,
	children,
}: {
	aside?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="flex min-h-6 items-center justify-between gap-2">
			{children}
			{aside}
		</div>
	);
}

export function TextAreaField({
	label,
	aside,
	value,
	onChange,
	placeholder,
	rows = 4,
	autoFocus,
	className,
	ref,
	lock,
}: {
	label: string;
	aside?: ReactNode;
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	rows?: number;
	autoFocus?: boolean;
	className?: string;
	ref?: Ref<HTMLTextAreaElement>;
	lock?: ReactNode;
}) {
	const id = useId();
	const [draft, setDraft] = useWriteThrough(value, onChange);
	const locked = Boolean(lock);
	return (
		<div className={cn("flex flex-col gap-1", className)}>
			<FieldHeader aside={aside}>
				<label htmlFor={id}>
					<FieldLabel>{label}</FieldLabel>
				</label>
			</FieldHeader>
			<div className="relative flex grow flex-col">
				<Textarea
					ref={ref}
					id={id}
					size="sm"
					rows={rows}
					autoFocus={autoFocus && !locked}
					readOnly={locked}
					aria-disabled={locked}
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					placeholder={placeholder}
					className="grow resize-none"
				/>
				{locked && (
					<div className="absolute inset-0 flex items-center justify-center">
						{lock}
					</div>
				)}
			</div>
		</div>
	);
}

export function SwitchField({
	label,
	checked,
	lockedReason,
	onCheckedChange,
}: {
	label: string;
	checked: boolean;
	/** Keeps the switch where it is and says why in a tooltip. */
	lockedReason?: string;
	onCheckedChange: (checked: boolean) => void;
}) {
	const id = useId();
	const control = (
		<Switch
			id={id}
			checked={checked}
			aria-disabled={lockedReason !== undefined}
			aria-description={lockedReason}
			onCheckedChange={lockedReason ? undefined : onCheckedChange}
		/>
	);
	return (
		<div className="flex min-h-6 items-center gap-2">
			<label htmlFor={id} className="flex">
				<FieldLabel>{label}</FieldLabel>
			</label>
			{lockedReason ? (
				<SimpleTooltip label={lockedReason}>
					<span className="flex">{control}</span>
				</SimpleTooltip>
			) : (
				control
			)}
		</div>
	);
}

function TextField({
	label,
	value,
	onChange,
	placeholder,
}: {
	label: string;
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
}) {
	const [draft, setDraft] = useWriteThrough(value, onChange);
	return (
		<label className="flex flex-col gap-1">
			<FieldLabel>{label}</FieldLabel>
			<Input
				size="sm"
				value={draft}
				onChange={(e) => setDraft(e.target.value)}
				placeholder={placeholder}
			/>
		</label>
	);
}

function EnumField({
	label,
	options,
	value,
	onChange,
}: {
	label: string;
	options: readonly string[];
	value: string;
	onChange: (value: string) => void;
}) {
	return (
		<div className="flex flex-col gap-1">
			<FieldLabel>{label}</FieldLabel>
			<SelectMenu
				value={value}
				onChange={onChange}
				options={["", ...options].map((option) => ({
					value: option,
					label: option || UNSET,
				}))}
				contentClassName="max-h-64 min-w-(--radix-dropdown-menu-trigger-width)"
				itemClassName="text-muted-foreground"
			>
				<SelectMenuTrigger
					aria-label={`${label}: ${value || "None"}`}
					className="w-full"
				>
					<span className={value ? "text-foreground" : "text-muted-foreground"}>
						{value || UNSET}
					</span>
				</SelectMenuTrigger>
			</SelectMenu>
		</div>
	);
}

/** Text and enum attributes as labelled form fields, two to a row. */
export function AttributeFields({
	element,
	defs,
}: {
	element: CanvasElement;
	defs: AttributeDef[];
}) {
	const editor = useSlateStatic();
	const attrs = flatAttributes(element);

	return (
		<div className="grid grid-cols-2 content-start gap-2">
			{defs.map(({ key, label, edit }) => {
				const value = attrs[key] ?? "";
				const set = (next: string) =>
					mergeAttrs(editor, element.id, { [key]: next || undefined });
				return edit?.kind === "enum" ? (
					<EnumField
						key={key}
						label={label}
						options={edit.value.options}
						value={value}
						onChange={set}
					/>
				) : (
					<TextField
						key={key}
						label={label}
						value={value}
						onChange={set}
						placeholder={edit?.kind === "text" ? edit.placeholder : undefined}
					/>
				);
			})}
		</div>
	);
}
