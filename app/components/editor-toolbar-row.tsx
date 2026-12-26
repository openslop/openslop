import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The editor's top row, shared with the route's loading skeleton so nothing shifts on load. */
export function EditorToolbarRow({
	avatar,
	title,
	actions,
	className,
}: {
	avatar: ReactNode;
	title: ReactNode;
	actions: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"relative z-40 grid w-full shrink-0 grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center justify-items-start gap-3 py-1.5 pr-4 pl-0",
				className,
			)}
		>
			<div className="flex w-14 shrink-0 justify-center pl-1 lg:w-[72px]">
				{avatar}
			</div>
			{title}
			<div className="flex items-center justify-end gap-2 justify-self-end">
				{actions}
			</div>
		</div>
	);
}
