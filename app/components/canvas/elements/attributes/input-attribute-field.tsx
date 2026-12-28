"use client";

import { useState, type ComponentProps } from "react";
import { RotateCcw } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";

type InputProps = Omit<
	ComponentProps<typeof Input>,
	"value" | "onChange" | "onBlur" | "onKeyDown" | "aria-invalid"
>;

/** Kept on blur or Enter as `parse` normalizes it; empty or Reset clears it, and anything `parse` refuses reverts. */
export function InputAttributeField({
	value,
	onCommit,
	label,
	parse,
	...inputProps
}: InputProps & {
	value: string;
	onCommit: (value: string | null) => void;
	label: string;
	parse: (text: string) => string | undefined;
}) {
	const [draft, setDraft] = useState(value);
	const text = draft.trim();
	const parsed = text === "" ? null : parse(text);
	const invalid = parsed === undefined;

	const commit = () => {
		if (invalid) return setDraft(value);
		if (parsed !== (value || null)) onCommit(parsed);
	};

	return (
		<div className="flex items-center gap-1">
			{value ? (
				<TooltipIconButton
					label={`Reset ${label.toLowerCase()}`}
					variant="quiet"
					onClick={() => onCommit(null)}
				>
					<RotateCcw />
				</TooltipIconButton>
			) : null}
			<Input
				size="sm"
				autoComplete="off"
				{...inputProps}
				aria-invalid={invalid || undefined}
				value={draft}
				onChange={(event) => setDraft(event.target.value)}
				onBlur={commit}
				onKeyDown={(event) => {
					if (event.key === "Enter") event.currentTarget.blur();
				}}
			/>
		</div>
	);
}
