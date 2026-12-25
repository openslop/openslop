"use client";

import { createPortal } from "react-dom";

/** Drawn by the dragged clip into the overlay, so it crosses every lane. */
export function TimelineSnapGuide({
	snappedSec,
	pxPerSec,
	container,
}: {
	snappedSec: number | null;
	pxPerSec: number;
	container: HTMLElement | null;
}) {
	if (snappedSec === null || !container) return null;
	return createPortal(
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-y-0 left-0 z-10 w-px bg-foreground"
			style={{ transform: `translateX(${snappedSec * pxPerSec}px)` }}
		/>,
		container,
	);
}
