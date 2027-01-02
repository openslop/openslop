"use client";

import { Fragment, useMemo, type ReactNode } from "react";
import { ReactEditor, useSlateStatic } from "slate-react";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "@/components/ui/popover";
import { EmptyState } from "@/components/ui/empty-state";
import { FolderOpen, Plus, Search } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { SectionTitle } from "@/components/ui/section-title";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { MenuSeparator } from "@/components/ui/separator";
import { ASSET_KIND_SPECS } from "@/lib/canvas/assets";
import type { Mention, MentionGroup } from "@/lib/canvas/name-refs";
import { cn } from "@/lib/utils";
import { MENTION_FILTERS, type MentionFilter } from "../hooks/use-mention";
import { ASSET_KIND_ICONS } from "./asset-kinds";
import { NamedAssetImage } from "./named-asset-image";
import { PictureAvatar } from "./picture-avatar";

const filterLabel = (filter: MentionFilter) =>
	filter === "all" ? "All" : ASSET_KIND_SPECS[filter].plural;

const FILTER_OPTIONS = MENTION_FILTERS.map((filter) => ({
	value: filter,
	label: filterLabel(filter),
}));

export const optionId = (listboxId: string, index: number) =>
	`${listboxId}-${index}`;

const scrollIntoView = (row: HTMLElement | null) =>
	row?.scrollIntoView({ block: "nearest" });

function MentionOption({
	id,
	active,
	onHighlight,
	onSelect,
	children,
}: {
	id: string;
	active: boolean;
	onHighlight: () => void;
	onSelect: () => void;
	children: ReactNode;
}) {
	return (
		<div
			ref={active ? scrollIntoView : undefined}
			id={id}
			role="option"
			aria-selected={active}
			onPointerMove={active ? undefined : onHighlight}
			onClick={onSelect}
			className={cn(
				"flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-label",
				active && "bg-surface-hover",
			)}
		>
			{children}
		</div>
	);
}

function NoMentions({
	filter,
	searching,
}: {
	filter: MentionFilter;
	searching: boolean;
}) {
	if (searching) return <EmptyState icon={Search} title="No matches" />;
	return filter === "all" ? (
		<EmptyState icon={FolderOpen} title="No assets yet" />
	) : (
		<EmptyState
			icon={ASSET_KIND_ICONS[filter]}
			title={`No ${ASSET_KIND_SPECS[filter].plural.toLowerCase()} yet`}
		/>
	);
}

/** The named assets `@` can name, all under a heading per kind or one kind alone, and a row that creates another. */
export function MentionMenu({
	mention,
	filter,
	groups,
	activeIndex,
	createIndex,
	listboxId,
	onFilterChange,
	onHighlight,
	onChoose,
	onDismiss,
}: {
	mention: Mention;
	filter: MentionFilter;
	groups: MentionGroup[];
	activeIndex: number;
	createIndex: number;
	listboxId: string;
	onFilterChange: (filter: MentionFilter) => void;
	onHighlight: (index: number) => void;
	onChoose: (index: number) => void;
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
				aria-label="Named assets"
				className="flex max-h-80 w-72 flex-col gap-1 p-1 font-body"
				onMouseDown={keepFocus}
				onOpenAutoFocus={(event) => event.preventDefault()}
				onCloseAutoFocus={(event) => event.preventDefault()}
			>
				<SegmentedControl
					value={filter}
					options={FILTER_OPTIONS}
					onChange={onFilterChange}
					ariaLabel="Kind"
					width="fill"
				/>
				<span role="status" className="sr-only">
					{filterLabel(filter)}
				</span>
				<div
					id={listboxId}
					role="listbox"
					aria-label="Named assets"
					className="flex min-h-0 flex-col"
				>
					<MentionOption
						id={optionId(listboxId, createIndex)}
						active={activeIndex === createIndex}
						onHighlight={() => onHighlight(createIndex)}
						onSelect={() => onChoose(createIndex)}
					>
						<PictureAvatar fallback={<Plus size={ICON_SIZES.header} />} />
						New asset
					</MentionOption>
					<div className="overflow-y-auto">
						{groups.map(({ kind, names, start }) => {
							const KindIcon = ASSET_KIND_ICONS[kind];
							return (
								<Fragment key={kind}>
									{start > 0 && <MenuSeparator />}
									<div role="group" aria-label={ASSET_KIND_SPECS[kind].plural}>
										{filter === "all" && (
											<SectionTitle className="flex items-center gap-1.5 px-2 py-1.5">
												<KindIcon size="1em" />
												{ASSET_KIND_SPECS[kind].plural}
											</SectionTitle>
										)}
										{names.map((name, i) => (
											<MentionOption
												key={name}
												id={optionId(listboxId, start + i)}
												active={start + i === activeIndex}
												onHighlight={() => onHighlight(start + i)}
												onSelect={() => onChoose(start + i)}
											>
												<NamedAssetImage name={name} />
												<span className="min-w-0 truncate">{name}</span>
											</MentionOption>
										))}
									</div>
								</Fragment>
							);
						})}
					</div>
				</div>
				{groups.length === 0 && (
					<NoMentions filter={filter} searching={mention.query !== ""} />
				)}
			</PopoverContent>
		</Popover>
	);
}
