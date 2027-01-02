import type { MouseEventHandler } from "react";

/** A press that leaves a text caret where it is, except in an input, which saves as it loses focus. */
export const keepFocus: MouseEventHandler<HTMLElement> = (event) => {
	if (document.activeElement instanceof HTMLInputElement) return;
	event.preventDefault();
};
