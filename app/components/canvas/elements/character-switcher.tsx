"use client";

import { useSlateStatic } from "slate-react";
import { Badge } from "@/components/ui/badge";
import {
	DropdownMenuItem,
	DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { AlertCircleFilled, Plus } from "@/components/ui/icon";
import { keepFocus } from "@/components/ui/keep-focus";
import { SelectMenu } from "@/components/ui/select-menu";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import type { ContentElement } from "@/lib/canvas/types";
import { useNamesOfKind } from "@/lib/canvas/use-assets";
import { useAssetEditors } from "./asset-edit-context";
import { NamedAssetImage } from "./named-asset-image";

const LABEL = "Select which character speaks";

const missingReason = (name: string | undefined) =>
	name ? `No character named ${name}` : "No character picked for this line";

function CharacterPill({ name }: { name: string }) {
	return (
		<div className="inline-flex h-6 max-w-[140px] shrink-0 items-center gap-1.5 rounded-md pl-1 pr-2 text-muted-foreground transition-colors hover:bg-button-hover hover:text-foreground">
			<NamedAssetImage name={name} className="rounded-md" />
			<span className="truncate text-label-xs font-medium text-foreground">
				{name}
			</span>
		</div>
	);
}

function MissingCharacter({ name }: { name: string | undefined }) {
	return (
		<Badge variant="indicator" size="xs" className="max-w-[140px]">
			<AlertCircleFilled />
			<span className="min-w-0 truncate">{name || "No character"}</span>
		</Badge>
	);
}

export function CharacterSwitcher({ element }: { element: ContentElement }) {
	const editor = useSlateStatic();
	const names = useNamesOfKind("character");
	const { openCreateNamedAsset } = useAssetEditors();
	const currentName = element.generationAttributes?.name;
	const knownName =
		currentName && names.includes(currentName) ? currentName : undefined;
	const tooltip = knownName ? LABEL : missingReason(currentName);

	return (
		<SelectMenu
			value={currentName ?? ""}
			onChange={(name) => mergeAttrs(editor, element.id, { name })}
			options={names.map((name) => ({ value: name, label: name }))}
			tooltip={tooltip}
			contentClassName="max-h-64"
			footer={
				<>
					{names.length > 0 && <DropdownMenuSeparator />}
					<DropdownMenuItem
						onSelect={() => openCreateNamedAsset({ kind: "character" })}
						className="py-1"
					>
						<Plus />
						New character
					</DropdownMenuItem>
				</>
			}
		>
			<button
				type="button"
				aria-label={knownName ? LABEL : `${tooltip}. ${LABEL}`}
				onMouseDown={keepFocus}
				className="inline-flex cursor-pointer items-center rounded-md focus-ring"
			>
				{knownName ? (
					<CharacterPill name={knownName} />
				) : (
					<MissingCharacter name={currentName} />
				)}
			</button>
		</SelectMenu>
	);
}
