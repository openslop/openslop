"use client";

import { useRef } from "react";

/** The button that opened the menu or popover an element is in. */
function layerButton(element: Element): HTMLElement | null {
	const menu = element.closest("[role=menu][aria-labelledby]");
	const buttonId = menu?.getAttribute("aria-labelledby");
	if (buttonId) return document.getElementById(buttonId);
	const popover = element.closest("[data-slot=popover-content]");
	return (
		popover &&
		document.querySelector<HTMLElement>(`[aria-controls="${popover.id}"]`)
	);
}

/** Where focus can go once a dialog opened from the focused element closes, best first: a menu or popover may be gone by then, and so may its button when it only shows while its text field is in use. */
function returnTargets(): HTMLElement[] {
	const active = document.activeElement;
	if (!(active instanceof HTMLElement) || active === document.body) return [];
	const button = layerButton(active);
	const field = button?.closest<HTMLElement>("[contenteditable=true]");
	return [active, button, field].filter((target) => target != null);
}

type AutoFocusHandlers = {
	onOpenAutoFocus?: (event: Event) => void;
	onCloseAutoFocus?: (event: Event) => void;
};

/** For keyboard and screen-reader users: a closing dialog hands focus back to what opened it, since Radix sends it to the body without a trigger. A caller's handler can prevent it. */
export function useReturnFocus({
	onOpenAutoFocus,
	onCloseAutoFocus,
}: AutoFocusHandlers): Required<AutoFocusHandlers> {
	const targets = useRef<HTMLElement[]>([]);
	return {
		onOpenAutoFocus: (event) => {
			targets.current = returnTargets();
			onOpenAutoFocus?.(event);
		},
		onCloseAutoFocus: (event) => {
			onCloseAutoFocus?.(event);
			const target = targets.current.find(({ isConnected }) => isConnected);
			if (event.defaultPrevented || !target) return;
			event.preventDefault();
			target.focus();
		},
	};
}
