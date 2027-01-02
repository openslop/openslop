"use client";

import isEqual from "lodash/isEqual";
import { useId, useState, type KeyboardEvent } from "react";
import type { Editor } from "slate";
import { useSlateSelector, useSlateStatic } from "slate-react";
import { ASSET_KINDS, imageAssetNamesByKind } from "@/lib/canvas/assets";
import {
	insertNameRef,
	mentionAt,
	mentionGroups,
	type Mention,
} from "@/lib/canvas/name-refs";
import { useAssetEditors } from "../elements/asset-edit-context";

export const MENTION_FILTERS = ["all", ...ASSET_KINDS] as const;

export type MentionFilter = (typeof MENTION_FILTERS)[number];

const cycle = (index: number, step: number, count: number) =>
	(index + step + count) % count;

const selectNames = (editor: Editor) => imageAssetNamesByKind(editor.children);

/** `useSlateSelector` keeps the same `Mention` object until its value changes, so it keys the state below. */
export function useMention() {
	const editor = useSlateStatic();
	const { openCreateNamedAsset } = useAssetEditors();
	const listboxId = useId();
	const names = useSlateSelector(selectNames, isEqual);
	const typed = useSlateSelector(mentionAt, isEqual);
	const [dismissed, setDismissed] = useState(false);
	const [highlighted, setHighlighted] = useState<{
		for?: Mention;
		index: number;
	}>({ index: 0 });
	const [filter, setFilter] = useState<MentionFilter>("all");
	if (!typed && filter !== "all") setFilter("all");
	if (!typed && dismissed) setDismissed(false);

	const kinds = filter === "all" ? ASSET_KINDS : [filter];
	const groups = typed ? mentionGroups(names, typed.query, kinds) : [];
	const options = groups.flatMap((group) => group.names);
	const createIndex = options.length;
	const mention = dismissed ? undefined : typed;
	const activeIndex = highlighted.for === mention ? highlighted.index : 0;

	const insert = (name: string) => {
		const current = mentionAt(editor);
		if (current) insertNameRef(editor, current, name);
	};

	const highlight = (index: number) => setHighlighted({ for: mention, index });

	const move = (step: number) =>
		highlight(cycle(activeIndex, step, options.length + 1));

	const changeFilter = (next: MentionFilter) => {
		setFilter(next);
		highlight(0);
	};

	const moveFilter = (step: number) => {
		const index = MENTION_FILTERS.indexOf(filter);
		changeFilter(MENTION_FILTERS[cycle(index, step, MENTION_FILTERS.length)]);
	};

	const dismiss = () => setDismissed(true);

	const create = () => {
		if (!mention) return;
		dismiss();
		openCreateNamedAsset(
			{ kind: filter === "all" ? undefined : filter, name: mention.query },
			insert,
		);
	};

	const choose = (index: number) =>
		index === createIndex ? create() : insert(options[index]);

	const onKeyDown = (event: KeyboardEvent) => {
		const modified =
			event.shiftKey || event.ctrlKey || event.altKey || event.metaKey;
		if (!mention || modified) return;
		const actions: Record<string, () => void> = {
			ArrowDown: () => move(1),
			ArrowUp: () => move(-1),
			ArrowRight: () => moveFilter(1),
			ArrowLeft: () => moveFilter(-1),
			Enter: () => choose(activeIndex),
			Tab: () => choose(activeIndex),
		};
		const action = actions[event.key];
		if (!action) return;
		event.preventDefault();
		action();
	};

	return {
		mention,
		filter,
		changeFilter,
		groups,
		activeIndex,
		createIndex,
		highlight,
		listboxId,
		choose,
		dismiss,
		onKeyDown,
	};
}
