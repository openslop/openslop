import type { SyntheticEvent } from "react";

const stop = (event: SyntheticEvent) => event.stopPropagation();

/** An open dialog cancels scrolling everywhere outside itself, which includes a menu or popover opened from it. */
export const scrollOverDialog = { onWheel: stop, onTouchMove: stop };
