import type { ReactNode } from "react";

/** Covers the nearest positioned ancestor while files are dragged over it. */
export function DropHint({ children }: { children: ReactNode }) {
	return (
		<div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-card/90 font-body text-body text-foreground">
			{children}
		</div>
	);
}
