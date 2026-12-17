"use client";

import type { ComponentProps } from "react";
import { Editable } from "slate-react";
import { useMention } from "../hooks/use-mention";
import { MentionMenu, optionId } from "./mention-menu";

/** An editable where `@` opens the named asset menu; keys the menu leaves pass on to `onKeyDown`. */
export function MentionEditable({
	onKeyDown,
	...props
}: ComponentProps<typeof Editable>) {
	const menu = useMention();
	return (
		<>
			<Editable
				{...props}
				onKeyDown={(event) => {
					if (event.nativeEvent.isComposing) return;
					menu.onKeyDown(event);
					if (!event.defaultPrevented) onKeyDown?.(event);
				}}
				aria-controls={menu.mention && menu.listboxId}
				aria-activedescendant={
					menu.mention && optionId(menu.listboxId, menu.activeIndex)
				}
			/>
			{menu.mention && (
				<MentionMenu
					mention={menu.mention}
					groups={menu.groups}
					activeIndex={menu.activeIndex}
					listboxId={menu.listboxId}
					onHighlight={menu.highlight}
					onSelect={menu.select}
					onDismiss={menu.dismiss}
				/>
			)}
		</>
	);
}
