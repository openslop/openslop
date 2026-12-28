"use client";

import isEqual from "lodash/isEqual";
import { useId, useState, type KeyboardEvent } from "react";
import type { Editor } from "slate";
import { useSlateSelector, useSlateStatic } from "slate-react";
import { imageAssetNamesByKind } from "@/lib/canvas/assets";
import {
	insertNameRef,
	mentionAt,
	mentionGroups,
	type Mention,
} from "@/lib/canvas/name-refs";

const selectNames = (editor: Editor) => imageAssetNamesByKind(editor.children);

/** `useSlateSelector` keeps the same `Mention` object until its value changes, so it keys the state below. */
export function useMention() {
	const editor = useSlateStatic();
	const listboxId = useId();
	const names = useSlateSelector(selectNames, isEqual);
	const typed = useSlateSelector(mentionAt, isEqual);
	const [dismissed, setDismissed] = useState<Mention>();
	const [highlighted, setHighlighted] = useState<{
		for?: Mention;
		index: number;
	}>({ index: 0 });

	const groups = typed ? mentionGroups(names, typed.query) : [];
	const options = groups.flatMap((group) => group.names);
	const mention = typed !== dismissed && options.length > 0 ? typed : undefined;
	const activeIndex = highlighted.for === mention ? highlighted.index : 0;

	const select = (name: string) => {
		if (mention) insertNameRef(editor, mention, name);
	};

	const highlight = (index: number) => setHighlighted({ for: mention, index });

	const move = (step: number) =>
		highlight((activeIndex + step + options.length) % options.length);

	const onKeyDown = (event: KeyboardEvent) => {
		const name = options[activeIndex];
		if (!mention || !name) return;
		const actions: Record<string, () => void> = {
			ArrowDown: () => move(1),
			ArrowUp: () => move(-1),
			Enter: () => select(name),
			Tab: () => select(name),
		};
		const action = actions[event.key];
		if (!action) return;
		event.preventDefault();
		action();
	};

	return {
		mention,
		groups,
		activeIndex,
		highlight,
		listboxId,
		select,
		dismiss: () => setDismissed(mention),
		onKeyDown,
	};
}
