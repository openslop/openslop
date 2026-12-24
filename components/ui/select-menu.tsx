"use client";

import { type ComponentProps, type ReactNode } from "react";
import { Check, ChevronDown } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { Button } from "@/components/ui/button";
import { keepFocus } from "@/components/ui/keep-focus";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { selectTriggerClassName } from "@/components/ui/select";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** `chip` is as tall as a chip, for rows that carry one, so plain rows beside them line up. */
const ROW_SIZES = { default: "py-1", chip: "min-h-8 py-1" } as const;
type RowSize = keyof typeof ROW_SIZES;

export interface SelectMenuOption<T extends string> {
	value: T;
	label: ReactNode;
	icon?: ReactNode;
}

/** One row in a single-choice picker: a fixed check gutter so labels line up whether or not the row is selected. */
export function SelectMenuItem({
	selected,
	onSelect,
	size = "default",
	className,
	children,
	"aria-label": ariaLabel,
}: {
	selected: boolean;
	onSelect: () => void;
	size?: RowSize;
	className?: string;
	children: ReactNode;
	"aria-label"?: string;
}) {
	return (
		<DropdownMenuItem
			role="menuitemradio"
			aria-checked={selected}
			aria-label={ariaLabel}
			onSelect={onSelect}
			className={cn(ROW_SIZES[size], className)}
		>
			<CheckGutter selected={selected} />
			{children}
		</DropdownMenuItem>
	);
}

/** A row that acts instead of choosing, in the same check gutter so it lines up with the choices. */
export function SelectMenuAction({
	onSelect,
	size = "default",
	children,
}: {
	onSelect: () => void;
	size?: RowSize;
	children: ReactNode;
}) {
	return (
		<DropdownMenuItem onSelect={onSelect} className={ROW_SIZES[size]}>
			<CheckGutter selected={false} />
			{children}
		</DropdownMenuItem>
	);
}

/** A picker row that opens a submenu of `SelectMenuItem`s, in the same check gutter. Its content fills the row, so an `ml-auto` item sits by the chevron. */
export function SelectMenuSub({
	selected,
	trigger,
	size = "default",
	contentClassName,
	children,
}: {
	selected: boolean;
	trigger: ReactNode;
	size?: RowSize;
	contentClassName?: string;
	children: ReactNode;
}) {
	return (
		<DropdownMenuSub>
			<DropdownMenuSubTrigger className={ROW_SIZES[size]}>
				<CheckGutter selected={selected} />
				<span className="flex min-w-0 flex-1 items-center gap-2">
					{trigger}
				</span>
			</DropdownMenuSubTrigger>
			<DropdownMenuSubContent className={contentClassName}>
				{children}
			</DropdownMenuSubContent>
		</DropdownMenuSub>
	);
}

function CheckGutter({ selected }: { selected: boolean }) {
	return (
		<span className="flex w-3.5 shrink-0 items-center justify-center">
			{selected && <Check size={ICON_SIZES.header} />}
		</span>
	);
}

/** A control that sits inline with text: a badge on an element, a button in a composer. */
export const inlineControlClassName =
	"focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-label text-muted-foreground transition-colors hover:bg-button-hover hover:text-foreground disabled:pointer-events-none unavailable:opacity-40";

export function InlineMenuTrigger({
	className,
	children,
	...props
}: ComponentProps<"button">) {
	return (
		<button
			type="button"
			onMouseDown={keepFocus}
			className={cn(inlineControlClassName, "max-w-[140px]", className)}
			{...props}
		>
			{children}
			<ChevronDown size={ICON_SIZES.sm} className="text-muted-foreground" />
		</button>
	);
}

/** A ghost button that opens a menu: the icon names it, the text is its value. */
export function ButtonMenuTrigger({
	icon,
	className,
	children,
	...props
}: ComponentProps<typeof Button> & { icon?: ReactNode }) {
	return (
		<Button
			type="button"
			variant="ghost"
			size="sm"
			onMouseDown={keepFocus}
			className={cn("min-w-0", className)}
			{...props}
		>
			{icon}
			<span className="min-w-0 truncate">{children}</span>
			<ChevronDown size={ICON_SIZES.sm} />
		</Button>
	);
}

/** The Select trigger's face on a menu, for a picker whose rows are richer than a Select's. */
export function SelectMenuTrigger({
	className,
	children,
	...props
}: ComponentProps<"button">) {
	return (
		<button
			type="button"
			data-size="sm"
			className={cn(
				selectTriggerClassName,
				"px-2.5 hover:bg-surface-hover",
				className,
			)}
			{...props}
		>
			{children}
			<ChevronDown className="opacity-60" />
		</button>
	);
}

/** How a picker opens, and what its trigger says on hover. */
export type PickerMenuOptions = {
	side?: "top" | "bottom";
	align?: "start" | "center" | "end";
	tooltip?: ReactNode;
};

/** A menu hung off a trigger you supply, with its rows as `children`. */
export function PickerMenu({
	trigger,
	side = "bottom",
	align = "start",
	tooltip,
	contentClassName,
	children,
}: PickerMenuOptions & {
	trigger: ReactNode;
	contentClassName?: string;
	children: ReactNode;
}) {
	return (
		<Tooltip>
			<DropdownMenu modal={false}>
				<DropdownMenuTrigger asChild>
					{tooltip ? (
						<TooltipTrigger asChild>{trigger}</TooltipTrigger>
					) : (
						trigger
					)}
				</DropdownMenuTrigger>
				<DropdownMenuContent
					side={side}
					align={align}
					className={contentClassName}
				>
					{children}
				</DropdownMenuContent>
			</DropdownMenu>
			{tooltip && (
				<TooltipContent side={side === "bottom" ? "top" : "bottom"}>
					{tooltip}
				</TooltipContent>
			)}
		</Tooltip>
	);
}

/**
 * Picker hung off a trigger you supply as `children`, with menu semantics.
 * Use where the trigger is part of the surface (a badge, a toolbar button).
 *
 * For a standalone form field that renders its own trigger, use `SelectField`.
 */
export function SelectMenu<T extends string>({
	value,
	onChange,
	options,
	children,
	itemClassName,
	footer,
	...menu
}: PickerMenuOptions & {
	value: T;
	onChange: (value: T) => void;
	options: SelectMenuOption<T>[];
	children: ReactNode;
	contentClassName?: string;
	itemClassName?: string;
	footer?: ReactNode;
}) {
	return (
		<PickerMenu trigger={children} {...menu}>
			{options.map((option) => (
				<SelectMenuItem
					key={option.value}
					selected={option.value === value}
					onSelect={() => onChange(option.value)}
					className={itemClassName}
				>
					{option.icon}
					{option.label}
				</SelectMenuItem>
			))}
			{footer}
		</PickerMenu>
	);
}
