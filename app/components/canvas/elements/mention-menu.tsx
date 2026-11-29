"use client";

import { Fragment, useMemo } from "react";
import { ReactEditor, useSlateStatic } from "slate-react";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "@/components/ui/popover";
import { keepFocus } from "@/components/ui/keep-focus";
import { SectionTitle } from "@/components/ui/section-title";
import { Separator } from "@/components/ui/separator";
import { ASSET_KIND_SPECS, type AssetKind } from "@/lib/canvas/assets";
import type { Mention, MentionGroup } from "@/lib/canvas/name-refs";
import { cn } from "@/lib/utils";
import { ASSET_KIND_ICONS } from "./asset-kinds";
import { NamedAssetImage } from "./named-asset-image";

function KindIcon({ kind }: { kind: AssetKind }) {
	const Icon = ASSET_KIND_ICONS[kind];
	return <Icon size="1em" />;
}

export const optionId = (listboxId: string, index: number) =>
	`${listboxId}-${index}`;

function MentionOption({
	id,
	name,
	active,
	onHighlight,
	onSelect,
}: {
	id: string;
	name: string;
	active: boolean;
	onHighlight: () => void;
	onSelect: () => void;
}) {
	return (
		<div
			id={id}
			role="option"
			aria-selected={active}
			onPointerMove={active ? undefined : onHighlight}
			onPointerDown={keepFocus}
			onClick={onSelect}
			className={cn(
				"flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-label",
				active && "bg-surface-hover",
			)}
		>
			<NamedAssetImage name={name} />
			<span className="min-w-0 truncate">{name}</span>
		</div>
	);
}

/** The named assets `@` can name, under a heading per kind. */
export function MentionMenu({
	mention,
	groups,
	activeIndex,
	listboxId,
	onHighlight,
	onSelect,
	onDismiss,
}: {
	mention: Mention;
	groups: MentionGroup[];
	activeIndex: number;
	listboxId: string;
	onHighlight: (index: number) => void;
	onSelect: (name: string) => void;
	onDismiss: () => void;
}) {
	const editor = useSlateStatic();
	const caret = useMemo(
		() => ({
			current: {
				getBoundingClientRect: () =>
					ReactEditor.toDOMRange(editor, mention.range).getBoundingClientRect(),
			},
		}),
		[editor, mention],
	);

	return (
		<Popover open onOpenChange={(open) => open || onDismiss()}>
			<PopoverAnchor virtualRef={caret} />
			<PopoverContent
				align="start"
				className="max-h-64 w-48 overflow-y-auto p-1 font-body"
				onOpenAutoFocus={(event) => event.preventDefault()}
				onCloseAutoFocus={(event) => event.preventDefault()}
			>
				<div id={listboxId} role="listbox" aria-label="Named assets">
					{groups.map(({ kind, names, start }) => {
						const headingId = `${listboxId}-${kind}`;
						return (
							<Fragment key={kind}>
								{start > 0 && <Separator className="my-1" />}
								<div role="group" aria-labelledby={headingId}>
									<SectionTitle
										id={headingId}
										className="flex items-center gap-1.5 px-2 py-1.5"
									>
										<KindIcon kind={kind} />
										{ASSET_KIND_SPECS[kind].plural}
									</SectionTitle>
									{names.map((name, i) => (
										<MentionOption
											key={name}
											id={optionId(listboxId, start + i)}
											name={name}
											active={start + i === activeIndex}
											onHighlight={() => onHighlight(start + i)}
											onSelect={() => onSelect(name)}
										/>
									))}
								</div>
							</Fragment>
						);
					})}
				</div>
			</PopoverContent>
		</Popover>
	);
}
