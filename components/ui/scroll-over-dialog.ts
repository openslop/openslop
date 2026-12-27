import type { SyntheticEvent } from "react";

const stopPropagation = (event: SyntheticEvent) => event.stopPropagation();

/** An open dialog's scroll lock cancels scrolling in anything portaled outside it. */
export const scrollOverDialog = {
	onWheel: stopPropagation,
	onTouchMove: stopPropagation,
};
