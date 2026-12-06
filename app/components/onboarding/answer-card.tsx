import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** An element card lifted over the showcase. */
export function FloatingCard({
	className,
	children,
}: {
	className?: string;
	children: ReactNode;
}) {
	return (
		<div
			className={cn(
				"animate-fadeInUp flex rounded-md border border-border bg-element-card p-2 shadow-elevation-5",
				className,
			)}
		>
			{children}
		</div>
	);
}

/** One answer floated over the showcase: a thumbnail or type icon, a title, a muted line. */
export function AnswerCard({
	lead,
	title,
	trail,
	children,
}: {
	lead: ReactNode;
	title: string;
	trail?: ReactNode;
	children: ReactNode;
}) {
	return (
		<FloatingCard className="items-center gap-2.5">
			{lead}
			<div className="flex min-w-0 flex-1 flex-col">
				<p className="truncate text-label font-medium text-foreground">
					{title}
				</p>
				<div className="text-label-xs text-muted-foreground">{children}</div>
			</div>
			{trail}
		</FloatingCard>
	);
}

export function AnswerStack({ children }: { children: ReactNode }) {
	return (
		<div className="flex w-full max-w-80 flex-col gap-1.5">{children}</div>
	);
}
